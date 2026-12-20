"use client";

import type { WorkloadOptimizationResult } from "@/lib/cost-engine/types";
import type { WorkloadLineFormValue } from "@/lib/validation/workload";
import { ResultsSummaryHeader } from "@/components/results/ResultsSummaryHeader";
import { LeverBreakdownChart } from "@/components/results/LeverBreakdownChart";
import { LineBreakdownCard } from "@/components/results/LineBreakdownCard";
import { ConditionalCtaBanner } from "@/components/results/ConditionalCtaBanner";

interface ResultsViewProps {
  result: WorkloadOptimizationResult;
  sourceLines: WorkloadLineFormValue[];
  readOnly?: boolean;
  isSaving?: boolean;
  onEditWorkload?: () => void;
  onSaveAndShare?: () => void;
  onAlertSignup?: () => void;
}

export function ResultsView({
  result,
  sourceLines,
  readOnly = false,
  isSaving = false,
  onEditWorkload,
  onSaveAndShare,
  onAlertSignup,
}: ResultsViewProps) {
  const lineLookup = new Map(sourceLines.map((line) => [line.id, line]));

  return (
    <section
      id="results"
      aria-labelledby="results-heading"
      className="scroll-mt-6 space-y-6"
    >
      <ResultsSummaryHeader
        result={result}
        onEditWorkload={readOnly ? undefined : onEditWorkload}
      />

      <LeverBreakdownChart
        levers={result.levers}
        totalMonthlySavingsUsd={result.monthlySavingsUsd}
      />

      {!readOnly ? (
        <ConditionalCtaBanner
          result={result}
          isSaving={isSaving}
          onSaveAndShare={onSaveAndShare}
          onAlertSignup={onAlertSignup}
        />
      ) : null}

      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-[var(--text)]">
          Per-workload breakdown
        </h3>
        {result.lines.map((lineResult, idx) => {
          const source = lineLookup.get(lineResult.lineId);
          return (
            <LineBreakdownCard
              key={lineResult.lineId}
              lineResult={lineResult}
              lineLabel={source?.label || `Workload ${idx + 1}`}
              currentModelId={source?.modelId ?? lineResult.recommendedModelId}
            />
          );
        })}
      </div>

      <details className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--text-muted)]">
        <summary className="cursor-pointer text-sm font-medium text-[var(--text)]">
          How we calculated this
        </summary>
        <div className="mt-2 space-y-1.5 leading-relaxed">
          <p>
            Every figure is computed by a deterministic TypeScript engine — no
            LLM is involved in the math. Levers run in a strict sequential order
            (model downgrade → prompt caching → batch pricing → routing split →
            Meterline 20% committed discount last on remaining spend) so nothing
            is double-counted.
          </p>
          <p>
            Pricing assumptions trace to <code>PRICING_SOURCES.md</code> and
            model-tier eligibility follows <code>MODEL_TIERS.md</code>. Results
            are estimates based on your entered volume and token averages, not a
            quality or latency guarantee.
          </p>
        </div>
      </details>
    </section>
  );
}
