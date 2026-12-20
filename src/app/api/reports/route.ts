import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { optimizeWorkload } from "@/lib/cost-engine";
import { isDatabaseConfigured, saveReportWithLines } from "@/lib/db";
import { workloadFormSchema } from "@/lib/validation/workload";

function buildPublicUrl(slug: string, request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return `${configured.replace(/\/+$/, "")}/r/${slug}`;
  }
  const url = new URL(request.url);
  return `${url.origin}/r/${slug}`;
}

export async function POST(request: Request) {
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

    return NextResponse.json(
      {
        ok: true,
        slug,
        publicUrl: buildPublicUrl(slug, request),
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
