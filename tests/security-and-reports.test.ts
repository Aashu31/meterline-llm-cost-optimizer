import { describe, expect, it } from "vitest";
import { serializePublicReport } from "@/lib/db";
import { escapeHtml } from "@/lib/email/resend";
import {
  hashClientIp,
  isBodyTooLarge,
  isDailySpendCapExceeded,
} from "@/lib/security/guardrails";
import { leadCaptureSchema } from "@/lib/validation/report";

describe("IP hashing guardrail", () => {
  it("hashes deterministically for the same IP + salt and never leaks raw IP", () => {
    const rawIp = "203.0.113.42";
    const h1 = hashClientIp(rawIp, "test-salt-1");
    const h2 = hashClientIp(`  ${rawIp}  `, "test-salt-1");
    const hDifferentSalt = hashClientIp(rawIp, "test-salt-2");

    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
    expect(h1).not.toContain(rawIp);
    expect(h1).not.toBe(hDifferentSalt);
  });
});

describe("Daily LLM spend cap guardrail", () => {
  it("blocks requests when total spend is at/over cap or estimate would exceed cap", () => {
    expect(isDailySpendCapExceeded(0, 0.01, 5.0)).toBe(false);
    expect(isDailySpendCapExceeded(4.99, 0.01, 5.0)).toBe(false);
    expect(isDailySpendCapExceeded(4.995, 0.01, 5.0)).toBe(true);
    expect(isDailySpendCapExceeded(5.0, 0.001, 5.0)).toBe(true);
    expect(isDailySpendCapExceeded(6.0, 0.0, 5.0)).toBe(true);
  });
});

describe("Public report PII stripping", () => {
  it("strictly strips email, companyName, role, spendBand, and raw labels", () => {
    const snapshot = serializePublicReport(
      {
        id: "rpt-1",
        slug: "AbCdEfGhIjKlMnOp",
        currency: "USD",
        current_monthly_usd: "750.0000",
        optimized_monthly_usd: "18.6048",
        annual_savings_usd: "8776.7424",
        lever_breakdown_json: {
          savingsTier: "moderate",
          levers: {
            downgradeUsd: 705,
            cachingUsd: 6.75,
            batchUsd: 7.65,
            routingUsd: 7.344,
            committedDiscountUsd: 4.6512,
          },
          lines: [],
        },
        created_at: new Date("2026-12-21T00:00:00Z"),
        // Stray PII fields that must never survive serialization
        email: "founder@secretcorp.com",
        company_name: "Secret Corp",
        companyName: "Secret Corp",
        role: "CTO",
        spend_band: "10k_plus",
        spendBand: "10k_plus",
        ip_hash: "a".repeat(64),
      },
      [
        {
          id: "ln-1",
          label: "Private customer jane@example.com support",
          provider: "openai",
          model_id: "openai-gpt-4o",
          requests_per_month: 100_000,
          avg_input_tokens: 1_000,
          avg_output_tokens: 500,
          task_type: "chat",
          quality_requirement: "good_enough",
          repeated_prefix_pct: 50,
          batchable_pct: 40,
          recommended_model_id: "mistral-small-4",
          monthly_savings_usd: "731.3952",
          email: "founder@secretcorp.com",
          companyName: "Secret Corp",
          role: "CTO",
          spendBand: "10k_plus",
        },
      ],
    );

    const serialized = JSON.stringify(snapshot);
    expect(serialized).not.toContain("founder@secretcorp.com");
    expect(serialized).not.toContain("Secret Corp");
    expect(serialized).not.toContain("CTO");
    expect(serialized).not.toContain("10k_plus");
    expect(serialized).not.toContain("jane@example.com");
    expect(serialized).not.toContain("companyName");
    expect(serialized).not.toContain("spendBand");
    expect(snapshot.lines[0].label).toBe("Workload 1");
  });
});

describe("leadCaptureSchema validation", () => {
  it("accepts valid lead submissions and rejects invalid email or filled honeypot", () => {
    expect(
      leadCaptureSchema.safeParse({
        reportSlug: "AbCdEfGhIjKlMnOp",
        email: "USER@Example.com",
        companyName: "Acme",
        wantsPriceAlerts: true,
        website: "",
      }).success,
    ).toBe(true);

    expect(
      leadCaptureSchema.safeParse({
        reportSlug: "AbCdEfGhIjKlMnOp",
        email: "not-an-email",
        wantsPriceAlerts: false,
      }).success,
    ).toBe(false);

    expect(
      leadCaptureSchema.safeParse({
        reportSlug: "AbCdEfGhIjKlMnOp",
        email: "user@example.com",
        website: "https://spam-bot.invalid",
      }).success,
    ).toBe(false);
  });
});

describe("HTML escaping and payload size guard", () => {
  it("escapes HTML special characters for email templates", () => {
    expect(escapeHtml('<script>alert("x")</script> & \'y\'')).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;",
    );
  });

  it("blocks oversized Content-Length headers", () => {
    const okReq = new Request("https://example.com/api/intake", {
      method: "POST",
      headers: { "content-length": "1024" },
    });
    const bigReq = new Request("https://example.com/api/intake", {
      method: "POST",
      headers: { "content-length": String(100 * 1024) },
    });
    expect(isBodyTooLarge(okReq, 64 * 1024)).toBe(false);
    expect(isBodyTooLarge(bigReq, 64 * 1024)).toBe(true);
  });
});
