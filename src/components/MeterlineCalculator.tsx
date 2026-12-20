"use client";

import { useCallback, useState } from "react";
import { optimizeWorkload } from "@/lib/cost-engine";
import type { WorkloadOptimizationResult } from "@/lib/cost-engine/types";
import type { IntakeResponse } from "@/lib/validation/intake";
import type { WorkloadLineFormValue } from "@/lib/validation/workload";
import { formatUsd } from "@/lib/format";
import {
  createDefaultLine,
  createExampleWorkload,
  useWorkloadPersistence,
} from "@/hooks/useWorkloadPersistence";
import { PlainEnglishIntake } from "@/components/workload/PlainEnglishIntake";
import { WorkloadForm } from "@/components/workload/WorkloadForm";
import { ResultsView } from "@/components/results/ResultsView";

export function MeterlineCalculator() {
  const {
    lines,
    setLines,
    restoredDraft,
    savedLabel,
    resetDraft,
    dismissRestoredNotice,
  } = useWorkloadPersistence();

  const [result, setResult] = useState<WorkloadOptimizationResult | null>(null);
  const [calculatedLines, setCalculatedLines] = useState<
    WorkloadLineFormValue[]
  >([]);
  const [showReviewBanner, setShowReviewBanner] = useState(false);
  const [assumptionsSummary, setAssumptionsSummary] = useState<
    string | undefined
  >(undefined);
  const [confidenceNotes, setConfidenceNotes] = useState<
    Record<string, string>
  >({});
  const [announcement, setAnnouncement] = useState<string>("");

  const scrollToElement = useCallback((id: string) => {
    window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    });
  }, []);

  const handleExtracted = useCallback(
    (data: IntakeResponse) => {
      const nextLines: WorkloadLineFormValue[] = data.lines.map((line) => ({
        id: line.id,
        label: line.label,
        provider: line.provider,
        modelId: line.modelId,
        requestsPerMonth: line.requestsPerMonth,
        avgInputTokens: line.avgInputTokens,
        avgOutputTokens: line.avgOutputTokens,
        taskType: line.taskType,
        qualityRequirement: line.qualityRequirement,
        repeatedPrefixPct: line.repeatedPrefixPct,
        batchablePct: line.batchablePct,
        inferredFields: { ...line.inferredFields },
      }));

      const notes: Record<string, string> = {};
      for (const line of data.lines) {
        if (line.confidenceNote) {
          notes[line.id] = line.confidenceNote;
        }
      }

      setLines(nextLines);
      setConfidenceNotes(notes);
      setAssumptionsSummary(data.assumptionsSummary);
      setShowReviewBanner(true);
      setResult(null);
      setAnnouncement(
        `Extracted ${nextLines.length} workload ${nextLines.length === 1 ? "line" : "lines"}. Review inferred fields before calculating.`,
      );
      scrollToElement("workload-form");
    },
    [scrollToElement, setLines],
  );

  const handleUpdateLine = useCallback(
    (
      lineId: string,
      patch: Partial<WorkloadLineFormValue>,
      clearedFields: readonly string[],
    ) => {
      setLines((prev) =>
        prev.map((line) => {
          if (line.id !== lineId) {
            return line;
          }
          const nextInferred = line.inferredFields
            ? { ...line.inferredFields }
            : undefined;
          if (nextInferred) {
            for (const field of clearedFields) {
              if (field in nextInferred) {
                nextInferred[field] = false;
              }
            }
          }
          return {
            ...line,
            ...patch,
            ...(nextInferred ? { inferredFields: nextInferred } : {}),
          };
        }),
      );
    },
    [setLines],
  );

  const handleAddLine = useCallback(() => {
    setLines((prev) => {
      if (prev.length >= 20) {
        return prev;
      }
      const nextId = `line-${Date.now()}-${prev.length + 1}`;
      return [
        ...prev,
        {
          ...createDefaultLine(nextId),
          label: `Workload ${prev.length + 1}`,
        },
      ];
    });
  }, [setLines]);

  const handleRemoveLine = useCallback(
    (lineId: string) => {
      setLines((prev) => {
        if (prev.length <= 1) {
          return prev;
        }
        return prev.filter((line) => line.id !== lineId);
      });
    },
    [setLines],
  );

  const handleLoadExample = useCallback(() => {
    const example = createExampleWorkload();
    setLines(example);
    setConfidenceNotes({});
    setAssumptionsSummary(undefined);
    setShowReviewBanner(false);
    setResult(null);
    setAnnouncement("Loaded example 3-line workload.");
  }, [setLines]);

  const handleReset = useCallback(() => {
    resetDraft();
    setConfidenceNotes({});
    setAssumptionsSummary(undefined);
    setShowReviewBanner(false);
    setResult(null);
    setCalculatedLines([]);
    setAnnouncement("Workload reset to default.");
  }, [resetDraft]);

  const handleCalculate = useCallback(
    (validatedLines: WorkloadLineFormValue[]) => {
      const output = optimizeWorkload(validatedLines);
      setCalculatedLines(validatedLines);
      setResult(output);
      setAnnouncement(
        `Estimate ready: could save ${formatUsd(output.monthlySavingsUsd)} per month.`,
      );
      scrollToElement("results");
    },
    [scrollToElement],
  );

  return (
    <div className="space-y-8">
      <div className="sr-only" aria-live="polite" role="status">
        {announcement}
      </div>

      <PlainEnglishIntake
        onExtracted={handleExtracted}
        onFocusManualForm={() => scrollToElement("workload-form")}
      />

      <WorkloadForm
        lines={lines}
        savedLabel={savedLabel}
        restoredDraft={restoredDraft}
        showReviewBanner={showReviewBanner}
        assumptionsSummary={assumptionsSummary}
        confidenceNotes={confidenceNotes}
        onUpdateLine={handleUpdateLine}
        onAddLine={handleAddLine}
        onRemoveLine={handleRemoveLine}
        onLoadExample={handleLoadExample}
        onReset={handleReset}
        onDismissRestored={dismissRestoredNotice}
        onSubmit={handleCalculate}
      />

      {result ? (
        <ResultsView
          result={result}
          sourceLines={calculatedLines}
          onEditWorkload={() => scrollToElement("workload-form")}
        />
      ) : null}
    </div>
  );
}
