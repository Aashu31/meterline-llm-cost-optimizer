"use client";

import { useState } from "react";
import {
  workloadFormSchema,
  type WorkloadLineFormValue,
} from "@/lib/validation/workload";
import { WorkloadLineCard } from "@/components/workload/WorkloadLineCard";

const MAX_LINES = 20;

interface WorkloadFormProps {
  lines: WorkloadLineFormValue[];
  savedLabel: string;
  restoredDraft: boolean;
  showReviewBanner: boolean;
  assumptionsSummary?: string;
  confidenceNotes: Record<string, string>;
  onUpdateLine: (
    lineId: string,
    patch: Partial<WorkloadLineFormValue>,
    clearedFields: readonly string[],
  ) => void;
  onAddLine: () => void;
  onRemoveLine: (lineId: string) => void;
  onLoadExample: () => void;
  onReset: () => void;
  onDismissRestored: () => void;
  onSubmit: (validatedLines: WorkloadLineFormValue[]) => void;
}

export function WorkloadForm({
  lines,
  savedLabel,
  restoredDraft,
  showReviewBanner,
  assumptionsSummary,
  confidenceNotes,
  onUpdateLine,
  onAddLine,
  onRemoveLine,
  onLoadExample,
  onReset,
  onDismissRestored,
  onSubmit,
}: WorkloadFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [errorsByLineId, setErrorsByLineId] = useState<
    Record<string, Record<string, string>>
  >({});

  const hasAnyInferred = lines.some((line) =>
    Object.values(line.inferredFields ?? {}).some(Boolean),
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validated = workloadFormSchema.safeParse({ lines });

    if (!validated.success) {
      const nextErrors: Record<string, Record<string, string>> = {};
      for (const issue of validated.error.issues) {
        if (issue.path[0] === "lines" && typeof issue.path[1] === "number") {
          const line = lines[issue.path[1]];
          const field =
            typeof issue.path[2] === "string" ? issue.path[2] : "form";
          if (line) {
            nextErrors[line.id] = {
              ...(nextErrors[line.id] ?? {}),
              [field]: issue.message,
            };
          }
        }
      }
      setErrorsByLineId(nextErrors);
      setFormError("Please fix the highlighted fields before calculating.");
      return;
    }

    setErrorsByLineId({});
    setFormError(null);
    onSubmit(validated.data.lines);
  };

  return (
    <section
      id="workload-form"
      aria-labelledby="workload-form-heading"
      className="scroll-mt-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="workload-form-heading"
            className="text-xl font-semibold tracking-tight text-[var(--text)]"
          >
            Your workload
          </h2>
          <p className="text-xs text-[var(--text-muted)]" role="status">
            {savedLabel} · {lines.length} / {MAX_LINES} lines
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setErrorsByLineId({});
              onLoadExample();
            }}
            className="inline-flex min-h-[40px] items-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text)] transition hover:bg-[var(--surface-muted)]"
          >
            Load example workload
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setErrorsByLineId({});
              onReset();
            }}
            className="inline-flex min-h-[40px] items-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
          >
            Reset
          </button>
        </div>
      </div>

      {restoredDraft ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-xs text-[var(--text)]"
        >
          <span>Restored your saved draft from this browser.</span>
          <button
            type="button"
            onClick={onDismissRestored}
            className="font-medium text-[var(--primary)] underline-offset-2 hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {showReviewBanner || hasAnyInferred ? (
        <div
          role="status"
          className="rounded-[10px] border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <p className="font-medium">
            Review extracted values below — highlighted fields were inferred by
            AI.
          </p>
          {assumptionsSummary ? (
            <p className="mt-1 text-xs text-amber-900">{assumptionsSummary}</p>
          ) : (
            <p className="mt-1 text-xs text-amber-900">
              Edit any highlighted field to clear its Inferred badge before
              calculating.
            </p>
          )}
        </div>
      ) : null}

      {formError ? (
        <div
          role="alert"
          className="rounded-[10px] border border-[var(--danger)]/40 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {formError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-4">
          {lines.map((line, index) => (
            <WorkloadLineCard
              key={line.id}
              line={line}
              index={index}
              canRemove={lines.length > 1}
              confidenceNote={confidenceNotes[line.id]}
              fieldErrors={errorsByLineId[line.id] ?? {}}
              onChange={onUpdateLine}
              onRemove={onRemoveLine}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={onAddLine}
            disabled={lines.length >= MAX_LINES}
            className="inline-flex min-h-[44px] items-center rounded-[6px] border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--text)] transition hover:border-[var(--primary)] hover:text-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Add workload line
          </button>

          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] bg-[var(--primary)] px-6 text-sm font-semibold text-[var(--primary-ink)] shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition hover:opacity-95 focus:outline-2 focus:outline-offset-2 focus:outline-[var(--focus)]"
          >
            Calculate Savings
          </button>
        </div>

        <p className="text-xs text-[var(--text-muted)]">
          No login required. Your draft stays in your browser — email is only
          asked for after results.
        </p>
      </form>
    </section>
  );
}
