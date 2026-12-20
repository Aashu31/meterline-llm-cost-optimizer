"use client";

import { useState } from "react";
import {
  INTAKE_MAX_CHARS,
  INTAKE_MIN_CHARS,
  type IntakeResponse,
} from "@/lib/validation/intake";

const EXAMPLE_PROMPTS = [
  {
    label: "Support chatbot",
    text: "We run about 200k GPT-4o requests per month for customer support chat. Average 1,800 input tokens and 400 output tokens. Roughly 50% of the prompt is a repeated system message. Balanced quality is fine.",
  },
  {
    label: "RAG search",
    text: "Our internal RAG Q&A tool makes 120k Claude Opus calls a month with 3,000 input tokens and 350 output tokens. About 40% of retrieved context repeats across queries and latency is interactive.",
  },
  {
    label: "Batch summarisation",
    text: "We run 80k nightly document summarisation jobs per month on Gemini 3.1 Pro, averaging 4,000 input tokens and 500 output tokens. 100% can run in batch overnight.",
  },
] as const;

interface PlainEnglishIntakeProps {
  onExtracted: (data: IntakeResponse) => void;
  onFocusManualForm: () => void;
}

interface IntakeErrorResponse {
  error?: {
    code?: string;
    message?: string;
  };
}

export function PlainEnglishIntake({
  onExtracted,
  onFocusManualForm,
}: PlainEnglishIntakeProps) {
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [fallbackMessage, setFallbackMessage] = useState<string | null>(null);

  const trimmedLength = description.trim().length;
  const charCount = description.length;
  const isOverLimit = charCount > INTAKE_MAX_CHARS;
  const isTooShort = trimmedLength < INTAKE_MIN_CHARS;
  const canSubmit = !isLoading && !isOverLimit && !isTooShort;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    setIsLoading(true);
    setFallbackMessage(null);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: description.trim() }),
      });

      if (!response.ok) {
        let message =
          "AI extraction is unavailable right now. Your text is preserved — please enter your workload manually below.";
        try {
          const body = (await response.json()) as IntakeErrorResponse;
          if (body.error?.message) {
            message = body.error.message;
          }
        } catch {
          // Keep default safe message.
        }
        setFallbackMessage(message);
        return;
      }

      const body = (await response.json()) as {
        ok: boolean;
        data?: IntakeResponse;
      };
      if (!body.ok || !body.data) {
        setFallbackMessage(
          "We couldn't extract structured lines automatically. Please fill the manual form below.",
        );
        return;
      }

      onExtracted(body.data);
    } catch {
      setFallbackMessage(
        "Network error while extracting workload. Your text is preserved — please use the manual form below.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section
      aria-labelledby="ai-intake-heading"
      className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="ai-intake-heading"
          className="text-base font-semibold text-[var(--text)]"
        >
          Describe your workload in plain English
        </h2>
        <span className="text-xs text-[var(--text-muted)]">
          Optional AI helper — math is always deterministic
        </span>
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {EXAMPLE_PROMPTS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            disabled={isLoading}
            onClick={() => {
              setDescription(chip.text);
              setFallbackMessage(null);
            }}
            className="inline-flex min-h-[34px] items-center rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-xs font-medium text-[var(--text)] transition hover:border-[var(--primary)] hover:text-[var(--primary)] disabled:opacity-50"
          >
            {chip.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <div>
          <label htmlFor="plain-english-input" className="sr-only">
            Describe your LLM workload
          </label>
          <textarea
            id="plain-english-input"
            rows={4}
            value={description}
            disabled={isLoading}
            maxLength={INTAKE_MAX_CHARS + 100}
            onChange={(event) => {
              setDescription(event.target.value);
              if (fallbackMessage) {
                setFallbackMessage(null);
              }
            }}
            aria-invalid={isOverLimit}
            aria-describedby="intake-counter intake-privacy"
            placeholder="Example: We run ~200k GPT-4o calls/month for support chat, ~1,800 input and 400 output tokens. Half the prompt is the same system message."
            className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm leading-relaxed text-[var(--text)] placeholder:text-[var(--text-muted)]/75 focus:border-[var(--primary)] focus:outline-2 focus:outline-offset-1 focus:outline-[var(--focus)] disabled:opacity-60"
          />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span id="intake-privacy" className="text-[var(--text-muted)]">
              Don&apos;t paste secrets or personal data. Text is never saved.
            </span>
            <span
              id="intake-counter"
              className={`font-mono tabular-nums ${
                isOverLimit
                  ? "font-semibold text-[var(--danger)]"
                  : charCount >= 1800
                    ? "text-[var(--warning)]"
                    : "text-[var(--text-muted)]"
              }`}
            >
              {charCount} / {INTAKE_MAX_CHARS}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={!canSubmit}
            aria-busy={isLoading}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[6px] bg-zinc-900 px-4 text-sm font-medium text-white transition hover:bg-zinc-800 focus:outline-2 focus:outline-offset-2 focus:outline-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white"
                />
                Extracting…
              </>
            ) : (
              "Extract Workload"
            )}
          </button>

          <button
            type="button"
            onClick={onFocusManualForm}
            className="text-xs font-medium text-[var(--primary)] underline-offset-2 hover:underline"
          >
            Skip to manual form
          </button>
        </div>
      </form>

      {fallbackMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 rounded-[8px] border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-950"
        >
          <p className="font-medium">Manual form ready</p>
          <p className="mt-0.5 text-xs text-amber-900">{fallbackMessage}</p>
        </div>
      ) : null}
    </section>
  );
}
