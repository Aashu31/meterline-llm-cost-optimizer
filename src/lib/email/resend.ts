import { formatUsd } from "@/lib/format";

export interface SendReportEmailInput {
  to: string;
  publicUrl: string;
  currentMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
}

export interface SendReportEmailResult {
  sent: boolean;
  reason?: "RESEND_NOT_CONFIGURED" | "SEND_FAILED";
}

const DEFAULT_FROM = "Meterline <reports@resend.dev>";

/** Escapes HTML special characters to prevent injection inside HTML email bodies. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sanitizeHttpUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // Invalid URL falls through to empty safe href.
  }
  return "";
}

/**
 * Sends a transactional summary email via Resend REST API.
 * Gracefully degrades without throwing when RESEND_API_KEY is missing
 * or the upstream request fails. Never logs raw email addresses or keys.
 */
export async function sendReportEmail(
  input: SendReportEmailInput,
): Promise<SendReportEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.info(
      JSON.stringify({
        event: "resend_skipped",
        reason: "RESEND_NOT_CONFIGURED",
      }),
    );
    return { sent: false, reason: "RESEND_NOT_CONFIGURED" };
  }

  const safeUrl = sanitizeHttpUrl(input.publicUrl);
  const safeUrlHtml = escapeHtml(safeUrl);
  const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM;
  const subject = `Your Meterline LLM cost report (${formatUsd(input.annualSavingsUsd)}/yr est. savings)`;
  const text = [
    "Your deterministic Meterline LLM cost report is ready.",
    "",
    `Current monthly spend: ${formatUsd(input.currentMonthlyUsd)}`,
    `Optimized monthly spend: ${formatUsd(input.optimizedMonthlyUsd)}`,
    `Estimated monthly savings: ${formatUsd(input.monthlySavingsUsd)}`,
    `Estimated annual savings: ${formatUsd(input.annualSavingsUsd)}`,
    "",
    safeUrl ? `View and share your PII-free report: ${safeUrl}` : "",
    "",
    "Estimates are calculated deterministically from PRICING_SOURCES.md and MODEL_TIERS.md.",
  ]
    .filter(Boolean)
    .join("\n");

  const ctaHtml = safeUrl
    ? `<p style="margin: 24px 0;">
        <a href="${safeUrlHtml}" style="display: inline-block; background: #1F6A54; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 10px 18px; border-radius: 6px;">View shareable report</a>
      </p>`
    : "";

  const html = `
    <div style="font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; color: #1A1D1B; max-width: 560px; margin: 0 auto; padding: 24px;">
      <p style="font-size: 12px; font-weight: 600; color: #1F6A54; text-transform: uppercase; letter-spacing: 0.08em;">Meterline LLM Cost Optimizer</p>
      <h1 style="font-size: 22px; margin: 8px 0 16px;">Your LLM cost report is ready</h1>
      <p style="font-size: 14px; line-height: 1.5; color: #5F6762;">Here is your deterministic savings summary:</p>
      <ul style="font-size: 14px; line-height: 1.8; padding-left: 18px;">
        <li><strong>Current monthly spend:</strong> ${escapeHtml(formatUsd(input.currentMonthlyUsd))}</li>
        <li><strong>Optimized monthly spend:</strong> ${escapeHtml(formatUsd(input.optimizedMonthlyUsd))}</li>
        <li><strong>Estimated monthly savings:</strong> ${escapeHtml(formatUsd(input.monthlySavingsUsd))}</li>
        <li><strong>Estimated annual savings:</strong> ${escapeHtml(formatUsd(input.annualSavingsUsd))}</li>
      </ul>
      ${ctaHtml}
      <p style="font-size: 12px; color: #5F6762;">Estimates are based on your inputs and checked provider rates. This shared link contains zero personal data.</p>
    </div>
  `;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject,
        text,
        html,
      }),
    });

    if (!response.ok) {
      console.warn(
        JSON.stringify({
          event: "resend_failed",
          status: response.status,
        }),
      );
      return { sent: false, reason: "SEND_FAILED" };
    }

    return { sent: true };
  } catch {
    console.warn(
      JSON.stringify({
        event: "resend_failed",
        reason: "NETWORK_ERROR",
      }),
    );
    return { sent: false, reason: "SEND_FAILED" };
  }
}
