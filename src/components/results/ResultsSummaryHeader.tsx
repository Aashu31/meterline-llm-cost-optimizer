"use client";

import type { WorkloadOptimizationResult } from "@/lib/cost-engine/types";
import { formatPct, formatUsd } from "@/lib/format";

interface ResultsSummaryHeaderProps {
  result: WorkloadOptimizationResult;
  onEditWorkload?: () => void;
}

export function ResultsSummaryHeader({
  result,
  onEditWorkload,
}: ResultsSummaryHeaderProps) {
  const savingsPercentLabel = formatPct(
    result.monthlySavingsUsd,
    result.currentMonthlyUsd,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--primary)]">
            Deterministic estimate
          </p>
          <h2
            id="results-heading"
            className="text-2xl font-semibold tracking-tight text-[var(--text)]"
          >
            Your optimization summary
          </h2>
        </div>

        {onEditWorkload ? (
          <button
            type="button"
            onClick={onEditWorkload}
            className="inline-flex min-h-[40px] items-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-muted)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--focus)]"
          >
            Edit workload
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            Current Monthly Spend
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--text)] sm:text-3xl">
            {formatUsd(result.currentMonthlyUsd)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            List-price baseline across {result.lines.length}{" "}
            {result.lines.length === 1 ? "line" : "lines"}
          </p>
        </div>

        <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            Optimized Monthly Spend
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--primary)] sm:text-3xl">
            {formatUsd(result.optimizedMonthlyUsd)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {formatUsd(result.monthlySavingsUsd)} saved per month
          </p>
        </div>

        <div className="rounded-[10px] border border-[var(--primary)]/30 bg-[var(--accent)]/60 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[var(--text)]">
              Annual Savings
            </p>
            <span className="inline-flex items-center rounded-full bg-[var(--primary)] px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--primary-ink)]">
              {savingsPercentLabel} lower
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--text)] sm:text-3xl">
            {formatUsd(result.annualSavingsUsd)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Estimated monthly savings × 12
          </p>
        </div>
      </div>
    </div>
  );
}
