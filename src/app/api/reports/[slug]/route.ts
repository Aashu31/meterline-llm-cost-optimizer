import { NextResponse } from "next/server";
import { getPublicReportBySlug } from "@/lib/db";
import { reportSlugSchema } from "@/lib/validation/report";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const parsedSlug = reportSlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message: "Invalid report slug.",
        },
      },
      { status: 400 },
    );
  }

  try {
    const report = await getPublicReportBySlug(parsedSlug.data);
    if (!report) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "NOT_FOUND",
            message: "Report not found.",
          },
        },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { ok: true, report },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      },
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Failed to load report.",
        },
      },
      { status: 500 },
    );
  }
}
