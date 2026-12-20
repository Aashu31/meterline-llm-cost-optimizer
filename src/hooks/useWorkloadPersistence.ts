"use client";

import { useCallback, useEffect, useState } from "react";
import {
  workloadFormSchema,
  type WorkloadLineFormValue,
} from "@/lib/validation/workload";

export const WORKLOAD_STORAGE_KEY = "meterline_workload_v1";

export function createDefaultLine(id = "line-1"): WorkloadLineFormValue {
  return {
    id,
    label: "Support chat",
    provider: "openai",
    modelId: "openai-gpt-4o",
    requestsPerMonth: 150_000,
    avgInputTokens: 1_200,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 0,
    batchablePct: 0,
  };
}

export function createExampleWorkload(): WorkloadLineFormValue[] {
  return [
    {
      id: "example-1",
      label: "Customer support chatbot",
      provider: "openai",
      modelId: "openai-gpt-4o",
      requestsPerMonth: 250_000,
      avgInputTokens: 1_800,
      avgOutputTokens: 400,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 50,
      batchablePct: 0,
    },
    {
      id: "example-2",
      label: "Nightly ticket summarisation",
      provider: "anthropic",
      modelId: "anthropic-claude-opus-5-5",
      requestsPerMonth: 80_000,
      avgInputTokens: 2_500,
      avgOutputTokens: 350,
      taskType: "summarisation",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 20,
      batchablePct: 100,
    },
    {
      id: "example-3",
      label: "Webhook intent classifier",
      provider: "google",
      modelId: "google-gemini-3-1-pro",
      requestsPerMonth: 400_000,
      avgInputTokens: 600,
      avgOutputTokens: 80,
      taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPct: 60,
      batchablePct: 40,
    },
  ];
}

export function useWorkloadPersistence() {
  const [lines, setLines] = useState<WorkloadLineFormValue[]>(() => [
    createDefaultLine("line-1"),
  ]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [savedLabel, setSavedLabel] = useState<string>("Local draft ready");

  useEffect(() => {
    let cancelled = false;
    const hydrateTimer = window.setTimeout(() => {
      if (cancelled) {
        return;
      }
      try {
        const raw = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          const validated = workloadFormSchema.safeParse(parsed);
          if (validated.success) {
            setLines(validated.data.lines);
            setRestoredDraft(true);
            setSavedLabel("Saved locally");
          } else {
            // Graceful recovery from incompatible/corrupted payload.
            window.localStorage.removeItem(WORKLOAD_STORAGE_KEY);
          }
        }
      } catch {
        try {
          window.localStorage.removeItem(WORKLOAD_STORAGE_KEY);
        } catch {
          // Ignore storage access errors (private browsing / restricted context).
        }
      } finally {
        setIsHydrated(true);
      }
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(hydrateTimer);
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          WORKLOAD_STORAGE_KEY,
          JSON.stringify({ lines }),
        );
        setSavedLabel("Saved locally");
      } catch {
        setSavedLabel("Could not save locally");
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [lines, isHydrated]);

  const resetDraft = useCallback(() => {
    const fresh = [createDefaultLine("line-1")];
    setLines(fresh);
    setRestoredDraft(false);
    try {
      window.localStorage.removeItem(WORKLOAD_STORAGE_KEY);
      setSavedLabel("Draft cleared");
    } catch {
      setSavedLabel("Reset locally");
    }
  }, []);

  const dismissRestoredNotice = useCallback(() => {
    setRestoredDraft(false);
  }, []);

  return {
    lines,
    setLines,
    isHydrated,
    restoredDraft,
    savedLabel,
    resetDraft,
    dismissRestoredNotice,
  };
}
