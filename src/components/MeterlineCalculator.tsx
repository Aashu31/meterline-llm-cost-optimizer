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
import { LeadCaptureModal } from "@/components/results/LeadCaptureModal";

interface SavedReportRef {
  slug: string;
  publicUrl: string;
}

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

  const [isSavingReport, setIsSavingReport] = useState(false);
  const [savedReport, setSavedReport] = useState<SavedReportRef | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);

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
      setSavedReport(null);
      setShareError(null);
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
    setSavedReport(null);
    setShareError(null);
    setAnnouncement("Loaded example 3-line workload.");
  }, [setLines]);

  const handleReset = useCallback(() => {
    resetDraft();
    setConfidenceNotes({});
    setAssumptionsSummary(undefined);
    setShowReviewBanner(false);
    setResult(null);
    setCalculatedLines([]);
    setSavedReport(null);
    setShareError(null);
    setAnnouncement("Workload reset to default.");
  }, [resetDraft]);

  const handleCalculate = useCallback(
    (validatedLines: WorkloadLineFormValue[]) => {
      const output = optimizeWorkload(validatedLines);
      setCalculatedLines(validatedLines);
      setResult(output);
      setSavedReport(null);
      setShareError(null);
      setCopiedUrl(false);
      setAnnouncement(
        `Estimate ready: could save ${formatUsd(output.monthlySavingsUsd)} per month.`,
      );
      scrollToElement("results");
    },
    [scrollToElement],
  );

  const ensureSavedReport = useCallback(async (): Promise<SavedReportRef | null> => {
    if (savedReport) {
      return savedReport;
    }
    if (calculatedLines.length === 0) {
      return null;
    }

    setIsSavingReport(true);
    setShareError(null);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: calculatedLines }),
      });

      const body = (await response.json()) as {
        ok?: boolean;
        slug?: string;
        publicUrl?: string;
        error?: { message?: string };
      };

      if (!response.ok || !body.ok || !body.slug || !body.publicUrl) {
        setShareError(
          body.error?.message ?? "Could not save report right now.",
        );
        return null;
      }

      const created: SavedReportRef = {
        slug: body.slug,
        publicUrl: body.publicUrl,
      };
      setSavedReport(created);
      setAnnouncement("Report saved. Public share link ready.");
      return created;
    } catch {
      setShareError("Network error while saving your shareable report.");
      return null;
    } finally {
      setIsSavingReport(false);
    }
  }, [calculatedLines, savedReport]);

  const handleSaveAndShare = useCallback(async () => {
    await ensureSavedReport();
  }, [ensureSavedReport]);

  const handleOpenLeadModal = useCallback(async () => {
    const saved = await ensureSavedReport();
    if (saved) {
      setIsLeadModalOpen(true);
    }
  }, [ensureSavedReport]);

  const handleCopyShareUrl = useCallback(async () => {
    if (!savedReport) {
      return;
    }
    try {
      await navigator.clipboard.writeText(savedReport.publicUrl);
      setCopiedUrl(true);
      setAnnouncement("Shareable link copied to clipboard.");
      window.setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      setShareError("Could not copy automatically — select the URL above.");
    }
  }, [savedReport]);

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
        <div className="space-y-4">
          <ResultsView
            result={result}
            sourceLines={calculatedLines}
            isSaving={isSavingReport}
            onEditWorkload={() => scrollToElement("workload-form")}
            onSaveAndShare={handleSaveAndShare}
            onAlertSignup={handleOpenLeadModal}
          />

          {shareError ? (
            <div
              role="alert"
              className="rounded-[10px] border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
            >
              {shareError}
            </div>
          ) : null}

          {savedReport ? (
            <div
              role="status"
              className="flex flex-col gap-3 rounded-[10px] border border-[var(--primary)]/30 bg-[var(--accent)]/50 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold text-[var(--primary)]">
                  Public PII-free share link ready
                </p>
                <a
                  href={savedReport.publicUrl}
                  className="block truncate font-mono text-xs text-[var(--text)] underline-offset-2 hover:underline"
                >
                  {savedReport.publicUrl}
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyShareUrl}
                  className="inline-flex min-h-[40px] items-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-muted)]"
                >
                  {copiedUrl ? "Copied!" : "Copy link"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsLeadModalOpen(true)}
                  className="inline-flex min-h-[40px] items-center rounded-[6px] bg-[var(--primary)] px-3.5 text-xs font-semibold text-[var(--primary-ink)] hover:opacity-95"
                >
                  Email me this report
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {savedReport && result ? (
        <LeadCaptureModal
          open={isLeadModalOpen}
          reportSlug={savedReport.slug}
          publicUrl={savedReport.publicUrl}
          defaultWantsAlerts={result.savingsTier === "efficient"}
          onClose={() => setIsLeadModalOpen(false)}
        />
      ) : null}
    </div>
  );
}
