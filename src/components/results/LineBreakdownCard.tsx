"use client";

import { PROVIDER_LABELS, getModelById } from "@/data/models";
import type { LineOptimizationResult } from "@/lib/cost-engine/types";
import { formatPct, formatUsd } from "@/lib/format";

interface LineBreakdownCardProps {
  lineResult: LineOptimizationResult;
  lineLabel: string;
  currentModelId: string;
}

export function LineBreakdownCard({
  lineResult,
  lineLabel,
  currentModelId,
}: LineBreakdownCardProps) {
  const currentModel = getModelById(currentModelId);
  const recommendedModel = getModelById(lineResult.recommendedModelId);

  return (
    <article className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-base font-semibold text-[var(--text)]">
              {lineLabel}
            </h4>
            {lineResult.isAlreadyEfficient ? (
              <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-900">
                Already optimal
              </span>
            ) : null}
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {currentModel?.displayName ?? currentModelId} →{" "}
            <strong className="font-medium text-[var(--text)]">
              {recommendedModel?.displayName ?? lineResult.recommendedModelId}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-right font-mono tabular-nums">
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">Current</p>
            <p className="text-sm font-medium text-[var(--text)]">
              {formatUsd(lineResult.currentMonthlyUsd)}/mo
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">Recommended</p>
            <p className="text-sm font-semibold text-[var(--primary)]">
              {formatUsd(lineResult.optimizedMonthlyUsd)}/mo
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">Savings</p>
            <p className="text-sm font-semibold text-[var(--success)]">
              {formatUsd(lineResult.monthlySavingsUsd)}/mo (
              {formatPct(
                lineResult.monthlySavingsUsd,
                lineResult.currentMonthlyUsd,
              )}
              )
            </p>
          </div>
        </div>
      </div>

      <p className="text-sm text-[var(--text)]">
        {lineResult.recommendationReason}
      </p>

      {/* Top-3 Model Options */}
      {lineResult.topAlternatives.length > 0 ? (
        <div className="space-y-2">
          <h5 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Top-3 eligible model options
          </h5>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                  <th className="py-2 pr-3 font-medium">Model</th>
                  <th className="py-2 pr-3 font-medium">Provider</th>
                  <th className="py-2 pr-3 font-medium">Tier</th>
                  <th className="py-2 pr-3 text-right font-medium">Est./mo</th>
                  <th className="py-2 pr-3 text-right font-medium">
                    vs Current
                  </th>
                  <th className="py-2 font-medium">Tradeoff</th>
                </tr>
              </thead>
              <tbody>
                {lineResult.topAlternatives.map((alt) => {
                  const isRecommended =
                    alt.modelId === lineResult.recommendedModelId;
                  return (
                    <tr
                      key={alt.modelId}
                      className={`border-b border-[var(--border)]/70 last:border-b-0 ${
                        isRecommended ? "bg-[var(--accent)]/40" : ""
                      }`}
                    >
                      <td className="py-2.5 pr-3 font-medium text-[var(--text)]">
                        {alt.displayName}
                        {isRecommended ? (
                          <span className="ml-2 inline-flex rounded-full bg-[var(--primary)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--primary-ink)]">
                            Best
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2.5 pr-3 text-[var(--text-muted)]">
                        {PROVIDER_LABELS[alt.provider]}
                      </td>
                      <td className="py-2.5 pr-3 capitalize text-[var(--text-muted)]">
                        {alt.tier}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[var(--text)]">
                        {formatUsd(alt.monthlyCostUsd)}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[var(--success)]">
                        {alt.monthlySavingsUsd > 0
                          ? `-${formatUsd(alt.monthlySavingsUsd)}`
                          : "$0.00"}
                      </td>
                      <td className="py-2.5 text-xs text-[var(--text-muted)]">
                        {alt.tradeoffNote}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <details className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-muted)]/60 px-3 py-2 text-xs">
        <summary className="cursor-pointer font-medium text-[var(--text)]">
          View lever math for this line
        </summary>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-5 font-mono tabular-nums">
          <div>
            <dt className="font-sans text-[var(--text-muted)]">Downgrade</dt>
            <dd className="text-[var(--text)]">
              {formatUsd(lineResult.levers.downgradeUsd)}
            </dd>
          </div>
          <div>
            <dt className="font-sans text-[var(--text-muted)]">Caching</dt>
            <dd className="text-[var(--text)]">
              {formatUsd(lineResult.levers.cachingUsd)}
            </dd>
          </div>
          <div>
            <dt className="font-sans text-[var(--text-muted)]">Batch</dt>
            <dd className="text-[var(--text)]">
              {formatUsd(lineResult.levers.batchUsd)}
            </dd>
          </div>
          <div>
            <dt className="font-sans text-[var(--text-muted)]">Routing</dt>
            <dd className="text-[var(--text)]">
              {formatUsd(lineResult.levers.routingUsd)}
            </dd>
          </div>
          <div>
            <dt className="font-sans text-[var(--text-muted)]">
              Meterline 20%
            </dt>
            <dd className="text-[var(--text)]">
              {formatUsd(lineResult.levers.committedDiscountUsd)}
            </dd>
          </div>
        </dl>
      </details>
    </article>
  );
}
