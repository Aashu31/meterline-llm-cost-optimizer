import { NextResponse } from "next/server";
import {
  getPublicReportBySlug,
  getReportIdBySlug,
  isDatabaseConfigured,
  logApiUsage,
  markLeadEmailSent,
  saveLead,
} from "@/lib/db";
import { sendReportEmail } from "@/lib/email/resend";
import {
  checkEndpointRateLimit,
  isBodyTooLarge,
  resolveSafeReportUrl,
} from "@/lib/security/guardrails";
import { leadCaptureSchema } from "@/lib/validation/report";

const MAX_LEADS_BODY_BYTES = 64 * 1024;

export async function POST(request: Request) {
  if (isBodyTooLarge(request, MAX_LEADS_BODY_BYTES)) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "Request payload is too large.",
        },
      },
      { status: 413 },
    );
  }

  const rateLimit = await checkEndpointRateLimit(request, "/api/leads");
  if (!rateLimit.allowed) {
    await logApiUsage({
      ipHash: rateLimit.ipHash,
      endpoint: "/api/leads",
      statusCode: 429,
    });
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "RATE_LIMITED",
          message: "Too many requests. Please try again later.",
          retryAfterSec: rateLimit.retryAfterSec,
        },
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSec) },
      },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message: "Request body must be valid JSON.",
        },
      },
      { status: 400 },
    );
  }

  const parsed = leadCaptureSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message: firstIssue?.message ?? "Please check your submission.",
        },
      },
      { status: 400 },
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "DB_UNAVAILABLE",
          message: "Email capture requires DATABASE_URL to be configured.",
        },
      },
      { status: 503 },
    );
  }

  try {
    const reportId = await getReportIdBySlug(parsed.data.reportSlug);
    if (!reportId) {
      await logApiUsage({
        ipHash: rateLimit.ipHash,
        endpoint: "/api/leads",
        statusCode: 404,
      });
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "NOT_FOUND",
            message: "Referenced report was not found.",
          },
        },
        { status: 404 },
      );
    }

    const lead = await saveLead({
      reportId,
      email: parsed.data.email,
      companyName: parsed.data.companyName,
      role: parsed.data.role,
      spendBand: parsed.data.spendBand,
      wantsPriceAlerts: parsed.data.wantsPriceAlerts,
    });

    const shareUrl = resolveSafeReportUrl(parsed.data.reportSlug, request);
    const snapshot = await getPublicReportBySlug(parsed.data.reportSlug);

    let emailSent = false;
    if (snapshot) {
      const sendResult = await sendReportEmail({
        to: parsed.data.email,
        publicUrl: shareUrl,
        currentMonthlyUsd: snapshot.result.currentMonthlyUsd,
        optimizedMonthlyUsd: snapshot.result.optimizedMonthlyUsd,
        monthlySavingsUsd: snapshot.result.monthlySavingsUsd,
        annualSavingsUsd: snapshot.result.annualSavingsUsd,
      });
      emailSent = sendResult.sent;
      if (emailSent) {
        await markLeadEmailSent(lead.id).catch(() => {
          // Non-blocking status update failure.
        });
      }
    }

    await logApiUsage({
      ipHash: rateLimit.ipHash,
      endpoint: "/api/leads",
      statusCode: 201,
    });

    return NextResponse.json(
      {
        ok: true,
        leadId: lead.id,
        reportSlug: parsed.data.reportSlug,
        shareUrl,
        emailSent,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Could not save your request right now. Please try again.",
        },
      },
      { status: 500 },
    );
  }
}
