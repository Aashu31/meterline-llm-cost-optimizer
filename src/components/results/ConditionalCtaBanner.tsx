"use client";

import type { WorkloadOptimizationResult } from "@/lib/cost-engine/types";
import { formatUsd } from "@/lib/format";

interface ConditionalCtaBannerProps {
  result: WorkloadOptimizationResult;
  onSaveAndShare?: () => void;
  onAlertSignup?: () => void;
}

export function ConditionalCtaBanner({
  result,
  onSaveAndShare,
  onAlertSignup,
}: ConditionalCtaBannerProps) {
  if (result.savingsTier === "high") {
    return (
      <section
        aria-label="High savings recommendation"
        className="rounded-[12px] border border-[var(--primary)]/30 bg-[var(--primary)] p-5 sm:p-6 text-[var(--primary-ink)]"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl space-y-1.5">
            <p className="text-xs font-medium uppercase tracking-wider text-white/80">
              High savings opportunity
            </p>
            <h3 className="text-xl font-semibold">
              You could save {formatUsd(result.monthlySavingsUsd)}/mo (
              {formatUsd(result.annualSavingsUsd)}/yr)
            </h3>
            <p className="text-sm text-white/90">
              Book a Meterline walkthrough to validate these routing, caching,
              and committed-capacity levers against your real traffic mix.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onSaveAndShare}
              disabled={!onSaveAndShare}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] bg-white px-5 text-sm font-semibold text-[var(--primary)] transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-80"
            >
              {onSaveAndShare
                ? "Save & Share Report"
                : "Save & Share (Phase 4)"}
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (result.savingsTier === "efficient") {
    return (
      <section
        aria-label="Already efficient notice"
        className="rounded-[12px] border border-emerald-300 bg-emerald-50 p-5 sm:p-6 text-emerald-950"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl space-y-1.5">
            <h3 className="text-lg font-semibold">
              Your stack is already efficient
            </h3>
            <p className="text-sm text-emerald-900">
              Estimated optimization headroom is under $50/mo (
              {formatUsd(result.monthlySavingsUsd)}/mo). That&apos;s a good sign
              — no need for a sales call.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onAlertSignup}
              disabled={!onAlertSignup}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] border border-emerald-700/30 bg-white px-4 text-sm font-medium text-emerald-900 transition hover:bg-emerald-100/60 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {onAlertSignup
                ? "Get price-drop alerts"
                : "Price-drop alerts (coming in Phase 4)"}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Save and share report"
      className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-muted)] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl space-y-1">
          <h3 className="text-lg font-semibold text-[var(--text)]">
            Solid savings — {formatUsd(result.monthlySavingsUsd)}/mo back
          </h3>
          <p className="text-sm text-[var(--text-muted)]">
            Save a PII-stripped shareable snapshot for your team or revisit
            these numbers when your volume grows.
          </p>
        </div>

        <button
          type="button"
          onClick={onSaveAndShare}
          disabled={!onSaveAndShare}
          className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-ink)] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {onSaveAndShare ? "Save & Share Report" : "Save & Share (Phase 4)"}
        </button>
      </div>
    </section>
  );
}
