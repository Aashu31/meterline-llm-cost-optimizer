"use client";

import {
  PROVIDER_IDS,
  PROVIDER_LABELS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  getModelsByProvider,
} from "@/data/models";
import type {
  ModelTier,
  ProviderId,
  QualityRequirement,
  TaskType,
} from "@/lib/cost-engine/types";
import type { WorkloadLineFormValue } from "@/lib/validation/workload";
import { InferredBadge } from "@/components/workload/InferredBadge";

interface WorkloadLineCardProps {
  line: WorkloadLineFormValue;
  index: number;
  canRemove: boolean;
  confidenceNote?: string;
  fieldErrors: Record<string, string>;
  onChange: (
    lineId: string,
    patch: Partial<WorkloadLineFormValue>,
    clearedFields: readonly string[],
  ) => void;
  onRemove: (lineId: string) => void;
}

const TIER_BADGE_STYLES: Record<ModelTier, string> = {
  flagship: "bg-zinc-900 text-white",
  "mid-tier": "bg-[var(--accent)] text-[var(--primary)]",
  small: "bg-zinc-100 text-zinc-700",
};

function fieldWrapClass(isInferred: boolean): string {
  return isInferred
    ? "rounded-lg border border-amber-300 bg-amber-50/50 p-2.5 -m-2.5 transition-colors"
    : "";
}

function parseIntegerInput(raw: string): number {
  if (raw.trim() === "") {
    return 0;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
}

function parsePercentInput(raw: string): number {
  if (raw.trim() === "") {
    return 0;
  }
  const parsed = Number.parseFloat(raw);
  if (Number.isNaN(parsed)) {
    return 0;
  }
  return Math.min(100, Math.max(0, parsed));
}

export function WorkloadLineCard({
  line,
  index,
  canRemove,
  confidenceNote,
  fieldErrors,
  onChange,
  onRemove,
}: WorkloadLineCardProps) {
  const providerModels = getModelsByProvider(line.provider);
  const selectedModel = providerModels.find((m) => m.id === line.modelId);
  const inferred = line.inferredFields ?? {};
  const baseId = `line-${line.id}`;

  const handleProviderChange = (nextProvider: ProviderId) => {
    const models = getModelsByProvider(nextProvider);
    const nextModel = models[0];
    onChange(
      line.id,
      {
        provider: nextProvider,
        modelId: nextModel ? nextModel.id : line.modelId,
      },
      ["provider", "modelId"],
    );
  };

  return (
    <fieldset className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-2">
          <legend className="text-sm font-semibold text-[var(--text)]">
            Workload {index + 1}
          </legend>
          {selectedModel ? (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${TIER_BADGE_STYLES[selectedModel.tier]}`}
            >
              {selectedModel.tier}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => onRemove(line.id)}
          disabled={!canRemove}
          aria-label={`Remove workload ${index + 1}`}
          className="inline-flex min-h-[36px] items-center rounded-md border border-[var(--border)] px-2.5 text-xs font-medium text-[var(--text-muted)] transition hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Remove
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Label */}
        <div className={fieldWrapClass(Boolean(inferred.label))}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-label`}
              className="text-xs font-semibold text-[var(--text)]"
            >
              Workload label
            </label>
            {inferred.label ? <InferredBadge /> : null}
          </div>
          <input
            id={`${baseId}-label`}
            type="text"
            maxLength={80}
            value={line.label}
            aria-invalid={Boolean(fieldErrors.label)}
            aria-describedby={
              fieldErrors.label ? `${baseId}-label-err` : undefined
            }
            onChange={(event) =>
              onChange(line.id, { label: event.target.value }, ["label"])
            }
            placeholder="e.g. Support chat"
            className="min-h-[44px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
          />
          {fieldErrors.label ? (
            <p
              id={`${baseId}-label-err`}
              className="mt-1 text-xs text-[var(--danger)]"
            >
              {fieldErrors.label}
            </p>
          ) : null}
        </div>

        {/* Provider */}
        <div className={fieldWrapClass(Boolean(inferred.provider))}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-provider`}
              className="text-xs font-semibold text-[var(--text)]"
            >
              Provider
            </label>
            {inferred.provider ? <InferredBadge /> : null}
          </div>
          <select
            id={`${baseId}-provider`}
            value={line.provider}
            onChange={(event) =>
              handleProviderChange(event.target.value as ProviderId)
            }
            className="min-h-[44px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
          >
            {PROVIDER_IDS.map((provider) => (
              <option key={provider} value={provider}>
                {PROVIDER_LABELS[provider]}
              </option>
            ))}
          </select>
        </div>

        {/* Model */}
        <div className={fieldWrapClass(Boolean(inferred.modelId))}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-model`}
              className="text-xs font-semibold text-[var(--text)]"
            >
              Model
            </label>
            {inferred.modelId ? <InferredBadge /> : null}
          </div>
          <select
            id={`${baseId}-model`}
            value={line.modelId}
            aria-invalid={Boolean(fieldErrors.modelId)}
            aria-describedby={
              fieldErrors.modelId ? `${baseId}-model-err` : undefined
            }
            onChange={(event) =>
              onChange(line.id, { modelId: event.target.value }, ["modelId"])
            }
            className="min-h-[44px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
          >
            {providerModels.map((model) => (
              <option key={model.id} value={model.id}>
                {model.displayName} ({model.tier})
              </option>
            ))}
          </select>
          {fieldErrors.modelId ? (
            <p
              id={`${baseId}-model-err`}
              className="mt-1 text-xs text-[var(--danger)]"
            >
              {fieldErrors.modelId}
            </p>
          ) : null}
        </div>

        {/* Requests / month */}
        <div className={fieldWrapClass(Boolean(inferred.requestsPerMonth))}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-requests`}
              className="text-xs font-semibold text-[var(--text)]"
            >
              Requests / month
            </label>
            {inferred.requestsPerMonth ? <InferredBadge /> : null}
          </div>
          <input
            id={`${baseId}-requests`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={line.requestsPerMonth}
            aria-invalid={Boolean(fieldErrors.requestsPerMonth)}
            aria-describedby={
              fieldErrors.requestsPerMonth ? `${baseId}-req-err` : undefined
            }
            onChange={(event) =>
              onChange(
                line.id,
                { requestsPerMonth: parseIntegerInput(event.target.value) },
                ["requestsPerMonth"],
              )
            }
            className="min-h-[44px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-sm tabular-nums text-[var(--text)] focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
          />
          {fieldErrors.requestsPerMonth ? (
            <p
              id={`${baseId}-req-err`}
              className="mt-1 text-xs text-[var(--danger)]"
            >
              {fieldErrors.requestsPerMonth}
            </p>
          ) : null}
        </div>

        {/* Avg input tokens */}
        <div className={fieldWrapClass(Boolean(inferred.avgInputTokens))}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-input-tokens`}
              className="text-xs font-semibold text-[var(--text)]"
            >
              Avg input tokens
            </label>
            {inferred.avgInputTokens ? <InferredBadge /> : null}
          </div>
          <input
            id={`${baseId}-input-tokens`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={line.avgInputTokens}
            aria-invalid={Boolean(fieldErrors.avgInputTokens)}
            aria-describedby={
              fieldErrors.avgInputTokens ? `${baseId}-in-err` : undefined
            }
            onChange={(event) =>
              onChange(
                line.id,
                { avgInputTokens: parseIntegerInput(event.target.value) },
                ["avgInputTokens"],
              )
            }
            className="min-h-[44px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-sm tabular-nums text-[var(--text)] focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
          />
          {fieldErrors.avgInputTokens ? (
            <p
              id={`${baseId}-in-err`}
              className="mt-1 text-xs text-[var(--danger)]"
            >
              {fieldErrors.avgInputTokens}
            </p>
          ) : null}
        </div>

        {/* Avg output tokens */}
        <div className={fieldWrapClass(Boolean(inferred.avgOutputTokens))}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-output-tokens`}
              className="text-xs font-semibold text-[var(--text)]"
            >
              Avg output tokens
            </label>
            {inferred.avgOutputTokens ? <InferredBadge /> : null}
          </div>
          <input
            id={`${baseId}-output-tokens`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={line.avgOutputTokens}
            aria-invalid={Boolean(fieldErrors.avgOutputTokens)}
            aria-describedby={
              fieldErrors.avgOutputTokens ? `${baseId}-out-err` : undefined
            }
            onChange={(event) =>
              onChange(
                line.id,
                { avgOutputTokens: parseIntegerInput(event.target.value) },
                ["avgOutputTokens"],
              )
            }
            className="min-h-[44px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-sm tabular-nums text-[var(--text)] focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
          />
          {fieldErrors.avgOutputTokens ? (
            <p
              id={`${baseId}-out-err`}
              className="mt-1 text-xs text-[var(--danger)]"
            >
              {fieldErrors.avgOutputTokens}
            </p>
          ) : null}
        </div>

        {/* Task type */}
        <div className={fieldWrapClass(Boolean(inferred.taskType))}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-task`}
              className="text-xs font-semibold text-[var(--text)]"
            >
              Task type
            </label>
            {inferred.taskType ? <InferredBadge /> : null}
          </div>
          <select
            id={`${baseId}-task`}
            value={line.taskType}
            onChange={(event) =>
              onChange(
                line.id,
                { taskType: event.target.value as TaskType },
                ["taskType"],
              )
            }
            className="min-h-[44px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
          >
            {TASK_TYPES.map((task) => (
              <option key={task.value} value={task.value}>
                {task.label}
              </option>
            ))}
          </select>
        </div>

        {/* Quality requirement */}
        <div className={fieldWrapClass(Boolean(inferred.qualityRequirement))}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-quality`}
              className="text-xs font-semibold text-[var(--text)]"
            >
              Quality requirement
            </label>
            {inferred.qualityRequirement ? <InferredBadge /> : null}
          </div>
          <select
            id={`${baseId}-quality`}
            value={line.qualityRequirement}
            onChange={(event) =>
              onChange(
                line.id,
                {
                  qualityRequirement: event.target.value as QualityRequirement,
                },
                ["qualityRequirement"],
              )
            }
            className="min-h-[44px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
          >
            {QUALITY_REQUIREMENTS.map((quality) => (
              <option key={quality.value} value={quality.value}>
                {quality.label}
              </option>
            ))}
          </select>
        </div>

        {/* Repeated prefix % */}
        <div className={fieldWrapClass(Boolean(inferred.repeatedPrefixPct))}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-prefix`}
              className="text-xs font-semibold text-[var(--text)]"
            >
              Repeated prefix %
            </label>
            {inferred.repeatedPrefixPct ? <InferredBadge /> : null}
          </div>
          <div className="flex items-center gap-2">
            <input
              aria-label={`Repeated prefix slider for workload ${index + 1}`}
              type="range"
              min={0}
              max={100}
              value={line.repeatedPrefixPct}
              onChange={(event) =>
                onChange(
                  line.id,
                  { repeatedPrefixPct: parsePercentInput(event.target.value) },
                  ["repeatedPrefixPct"],
                )
              }
              className="h-2 w-full cursor-pointer accent-[var(--primary)]"
            />
            <input
              id={`${baseId}-prefix`}
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              value={line.repeatedPrefixPct}
              onChange={(event) =>
                onChange(
                  line.id,
                  { repeatedPrefixPct: parsePercentInput(event.target.value) },
                  ["repeatedPrefixPct"],
                )
              }
              className="min-h-[44px] w-20 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2 text-right font-mono text-sm tabular-nums text-[var(--text)] focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
            />
          </div>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Share of input tokens repeated (system prompt / RAG prefix).
          </p>
        </div>

        {/* Batchable % */}
        <div className={fieldWrapClass(Boolean(inferred.batchablePct))}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-batch`}
              className="text-xs font-semibold text-[var(--text)]"
            >
              Batchable %
            </label>
            {inferred.batchablePct ? <InferredBadge /> : null}
          </div>
          <div className="flex items-center gap-2">
            <input
              aria-label={`Batchable slider for workload ${index + 1}`}
              type="range"
              min={0}
              max={100}
              value={line.batchablePct}
              onChange={(event) =>
                onChange(
                  line.id,
                  { batchablePct: parsePercentInput(event.target.value) },
                  ["batchablePct"],
                )
              }
              className="h-2 w-full cursor-pointer accent-[var(--primary)]"
            />
            <input
              id={`${baseId}-batch`}
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              value={line.batchablePct}
              onChange={(event) =>
                onChange(
                  line.id,
                  { batchablePct: parsePercentInput(event.target.value) },
                  ["batchablePct"],
                )
              }
              className="min-h-[44px] w-20 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2 text-right font-mono text-sm tabular-nums text-[var(--text)] focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)]"
            />
          </div>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Share of requests that can run asynchronously in batch.
          </p>
        </div>
      </div>

      {confidenceNote ? (
        <p className="mt-3 text-xs text-[var(--text-muted)]">
          AI note: {confidenceNote}
        </p>
      ) : null}
    </fieldset>
  );
}
