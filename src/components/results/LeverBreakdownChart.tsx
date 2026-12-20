"use client";

import type { LeverBreakdown } from "@/lib/cost-engine/types";
import { formatPct, formatUsd } from "@/lib/format";

interface LeverBreakdownChartProps {
  levers: LeverBreakdown;
  totalMonthlySavingsUsd: number;
}

const LEVER_ROWS: ReadonlyArray<{
  key: keyof LeverBreakdown;
  step: number;
  label: string;
  description: string;
  barClass: string;
}> = [
  {
    key: "downgradeUsd",
    step: 1,
    label: "Model downgrade",
    description: "Cheapest eligible model matching your task & quality tier.",
    barClass: "bg-[#1F6A54]",
  },
  {
    key: "cachingUsd",
    step: 2,
    label: "Prompt caching",
    description: "Applied strictly to the post-downgrade active model.",
    barClass: "bg-[#2C8369]",
  },
  {
    key: "batchUsd",
    step: 3,
    label: "Batch pricing",
    description: "Applied strictly to the batchable share of remaining cost.",
    barClass: "bg-[#3E9B7F]",
  },
  {
    key: "routingUsd",
    step: 4,
    label: "Routing split",
    description: "Easy-request slice routed to a small model on remaining spend.",
    barClass: "bg-[#5DB299]",
  },
  {
    key: "committedDiscountUsd",
    step: 5,
    label: "Meterline 20% committed capacity",
    description: "Applied last to remaining post-lever spend — never baseline.",
    barClass: "bg-[#84C6B2]",
  },
];

export function LeverBreakdownChart({
  levers,
  totalMonthlySavingsUsd,
}: LeverBreakdownChartProps) {
  const safeTotal = Math.max(0, totalMonthlySavingsUsd);

  return (
    <section
      aria-labelledby="lever-breakdown-heading"
      className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3
            id="lever-breakdown-heading"
            className="text-base font-semibold text-[var(--text)]"
          >
            Savings by lever (sequential, non-double-counted)
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Each lever runs only on the remaining spend left by the previous
            step, so deltas sum cleanly to total savings.
          </p>
        </div>
        <p className="font-mono text-sm font-semibold tabular-nums text-[var(--text)]">
          Total {formatUsd(safeTotal)}/mo
        </p>
      </div>

      <ol className="space-y-3" aria-label="Sequential optimization levers">
        {LEVER_ROWS.map((row) => {
          const amount = Math.max(0, levers[row.key]);
          const widthPct =
            safeTotal > 0 ? Math.min(100, (amount / safeTotal) * 100) : 0;

          return (
            <li key={row.key} className="space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--surface-muted)] font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                    {row.step}
                  </span>
                  <span className="font-medium text-[var(--text)]">
                    {row.label}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 font-mono text-xs sm:text-sm tabular-nums">
                  <span className="text-[var(--text-muted)]">
                    {formatPct(amount, safeTotal)}
                  </span>
                  <span className="min-w-[72px] text-right font-semibold text-[var(--text)]">
                    {formatUsd(amount)}/mo
                  </span>
                </div>
              </div>

              <div
                className="h-3 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]"
                role="img"
                aria-label={`${row.label}: ${formatUsd(amount)} per month (${formatPct(amount, safeTotal)} of total savings)`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                  style={{ width: `${amount > 0 ? Math.max(1.5, widthPct) : 0}%` }}
                />
              </div>

              <p className="text-[11px] text-[var(--text-muted)]">
                {row.description}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
