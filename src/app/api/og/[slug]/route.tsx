import { ImageResponse } from "next/og";
import { getPublicReportBySlug } from "@/lib/db";
import { formatPct, formatUsd } from "@/lib/format";
import { reportSlugSchema } from "@/lib/validation/report";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const parsedSlug = reportSlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    return new Response("Invalid report link", { status: 400 });
  }

  const report = await getPublicReportBySlug(parsedSlug.data);
  if (!report) {
    return new Response("Report not found", { status: 404 });
  }

  const { currentMonthlyUsd, optimizedMonthlyUsd, monthlySavingsUsd, annualSavingsUsd, savingsTier } =
    report.result;
  const pctLabel = formatPct(monthlySavingsUsd, currentMonthlyUsd);
  const headline =
    savingsTier === "efficient"
      ? "Already running lean on LLM APIs"
      : `Save ${formatUsd(annualSavingsUsd)}/yr on LLM APIs`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FAFAF8",
          color: "#1A1D1B",
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "6px",
                backgroundColor: "#1F6A54",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                fontSize: "16px",
                fontWeight: 700,
              }}
            >
              M
            </div>
            <div style={{ display: "flex", fontSize: "24px", fontWeight: 700 }}>
              Meterline
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "20px",
                color: "#5F6762",
                marginLeft: "8px",
              }}
            >
              LLM Cost Optimizer
            </div>
          </div>

          <div
            style={{
              display: "flex",
              backgroundColor: "#DCEFE8",
              color: "#1F6A54",
              borderRadius: "999px",
              padding: "8px 18px",
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            {pctLabel} lower
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              display: "flex",
              fontSize: "20px",
              fontWeight: 600,
              color: "#1F6A54",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            Deterministic LLM cost estimate
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "64px",
              fontWeight: 700,
              lineHeight: 1.08,
              color: "#1A1D1B",
            }}
          >
            {headline}
          </div>
          <div
            style={{
              display: "flex",
              gap: "32px",
              marginTop: "12px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#FFFFFF",
                border: "1px solid #E3E5E1",
                borderRadius: "12px",
                padding: "20px 28px",
                minWidth: "280px",
              }}
            >
              <div style={{ display: "flex", fontSize: "18px", color: "#5F6762" }}>
                Current / month
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "40px",
                  fontWeight: 700,
                  marginTop: "6px",
                }}
              >
                {formatUsd(currentMonthlyUsd)}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#FFFFFF",
                border: "2px solid #1F6A54",
                borderRadius: "12px",
                padding: "20px 28px",
                minWidth: "280px",
              }}
            >
              <div style={{ display: "flex", fontSize: "18px", color: "#1F6A54" }}>
                Optimized / month
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "40px",
                  fontWeight: 700,
                  color: "#1F6A54",
                  marginTop: "6px",
                }}
              >
                {formatUsd(optimizedMonthlyUsd)}
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #E3E5E1",
            paddingTop: "20px",
            fontSize: "18px",
            color: "#5F6762",
          }}
        >
          <div style={{ display: "flex" }}>
            Sequential non-double-counted lever math
          </div>
          <div style={{ display: "flex" }}>Public snapshot · Zero PII</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    },
  );
}
