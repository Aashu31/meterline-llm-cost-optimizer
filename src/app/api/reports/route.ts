import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { optimizeWorkload } from "@/lib/cost-engine";
import {
  isDatabaseConfigured,
  logApiUsage,
  saveReportWithLines,
} from "@/lib/db";
import {
  checkEndpointRateLimit,
  isBodyTooLarge,
  resolveSafeReportUrl,
} from "@/lib/security/guardrails";
import { workloadFormSchema } from "@/lib/validation/workload";

const MAX_REPORTS_BODY_BYTES = 128 * 1024;

export async function POST(request: Request) {
  if (isBodyTooLarge(request, MAX_REPORTS_BODY_BYTES)) {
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

  const rateLimit = await checkEndpointRateLimit(request, "/api/reports");
  if (!rateLimit.allowed) {
    await logApiUsage({
      ipHash: rateLimit.ipHash,
      endpoint: "/api/reports",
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

  const parsed = workloadFormSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message: firstIssue?.message ?? "Invalid workload lines.",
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
          message:
            "Saving shareable reports requires DATABASE_URL to be configured on the server.",
        },
      },
      { status: 503 },
    );
  }

  try {
    // Re-run deterministic engine server-side; never trust client totals.
    const result = optimizeWorkload(parsed.data.lines);
    const slug = randomBytes(12).toString("base64url");
    await saveReportWithLines(slug, result, parsed.data.lines);

    await logApiUsage({
      ipHash: rateLimit.ipHash,
      endpoint: "/api/reports",
      statusCode: 201,
    });

    return NextResponse.json(
      {
        ok: true,
        slug,
        publicUrl: resolveSafeReportUrl(slug, request),
        result,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Could not save report right now. Please try again.",
        },
      },
      { status: 500 },
    );
  }
}
