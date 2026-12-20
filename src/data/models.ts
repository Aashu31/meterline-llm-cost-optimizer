import type {
  ModelPricing,
  ModelTier,
  ProviderId,
  QualityRequirement,
  TaskType,
} from "@/lib/cost-engine/types";

/**
 * Meterline committed-spend discount applied once, last, to the post-lever
 * optimized subtotal (never to baseline). Decimal fraction in [0, 1].
 */
export const METERLINE_COMMITTED_DISCOUNT_PCT = 0.20;

export const PROVIDER_IDS: readonly ProviderId[] = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "hosted_open_weight",
] as const;

export const PROVIDER_LABELS: Readonly<Record<ProviderId, string>> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  hosted_open_weight: "Hosted Open-Weight (Llama on Groq/Together)",
};

export interface LabeledOption<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly description: string;
}

export const TASK_TYPES: readonly LabeledOption<TaskType>[] = [
  {
    value: "chat",
    label: "Chat / Assistant",
    description: "Conversational support, assistants, and multi-turn Q&A.",
  },
  {
    value: "classification_extraction",
    label: "Classification / Extraction",
    description: "Tagging, routing pre-screens, and structured JSON extraction.",
  },
  {
    value: "summarisation",
    label: "Summarisation",
    description: "Document, transcript, and snippet digests.",
  },
  {
    value: "code_generation",
    label: "Code Generation",
    description: "Boilerplate, refactors, tests, and multi-file code tasks.",
  },
  {
    value: "rag_qa",
    label: "RAG / Q&A",
    description: "Grounded answers and synthesis over retrieved context.",
  },
  {
    value: "agentic_multi_step",
    label: "Agentic / Multi-step",
    description: "Planning, tool use, and multi-step orchestration.",
  },
] as const;

export const QUALITY_REQUIREMENTS: readonly LabeledOption<QualityRequirement>[] =
  [
    {
      value: "must_stay_frontier",
      label: "Must stay frontier",
      description:
        "Keep Tier 1 flagship models; skip automatic tier downgrades.",
    },
    {
      value: "good_enough",
      label: "Good enough is fine",
      description:
        "Balanced mid-tier target with optional cheap-leg routing.",
    },
    {
      value: "cheapest_that_works",
      label: "Cheapest that works",
      description:
        "Small/fast tier eligible to minimize cost where quality permits.",
    },
  ] as const;

const CHECKED_DATE = "2026-12-21";

/**
 * Versioned pricing registry matching the 6-provider lineup in PRICING_SOURCES.md
 * (flagship, mid-tier, and small per provider).
 *
 * NOTE: Rates below reflect official pricing documentation retrieved on 2026-12-21.
 * Cross-check against PRICING_SOURCES.md before final submission (root doc kept
 * untouched in Phase 1).
 */
export const MODELS: readonly ModelPricing[] = [
  // OpenAI
  {
    id: "openai-gpt-4o",
    provider: "openai",
    displayName: "GPT-4o",
    tier: "flagship",
    inputPer1M: 2.5,
    outputPer1M: 10.0,
    cacheReadPer1M: 1.25,
    batchDiscountPct: 0.5,
    supportsCaching: true,
    supportsBatch: true,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedDate: CHECKED_DATE,
    notes: "gpt-4o-2024-08-06 class; automatic prefix caching (>1,024 tokens).",
  },
  {
    id: "openai-gpt-4o-mini",
    provider: "openai",
    displayName: "GPT-4o mini",
    tier: "mid-tier",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheReadPer1M: 0.075,
    batchDiscountPct: 0.5,
    supportsCaching: true,
    supportsBatch: true,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedDate: CHECKED_DATE,
    notes: "gpt-4o-mini-2024-07-18 class; 50% batch discount.",
  },
  {
    id: "openai-gpt-4-1-nano",
    provider: "openai",
    displayName: "GPT-4.1 nano",
    tier: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.4,
    cacheReadPer1M: 0.025,
    batchDiscountPct: 0.5,
    supportsCaching: true,
    supportsBatch: true,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedDate: CHECKED_DATE,
    notes: "gpt-4.1-nano-2025-04-14 class; 1M context window.",
  },

  // Anthropic
  {
    id: "anthropic-claude-opus-5-5",
    provider: "anthropic",
    displayName: "Claude Opus 5.5",
    tier: "flagship",
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    cacheWritePer1M: 5.0,
    cacheReadPer1M: 0.2,
    batchDiscountPct: 0.5,
    supportsCaching: true,
    supportsBatch: true,
    sourceUrl: "https://docs.anthropic.com/en/docs/about-claude/pricing",
    checkedDate: CHECKED_DATE,
    notes: "5-min cache write 1.25x base input; cache read 0.05x base input.",
  },
  {
    id: "anthropic-claude-sonnet-5-5",
    provider: "anthropic",
    displayName: "Claude Sonnet 5.5",
    tier: "mid-tier",
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cacheWritePer1M: 2.5,
    cacheReadPer1M: 0.1,
    batchDiscountPct: 0.5,
    supportsCaching: true,
    supportsBatch: true,
    sourceUrl: "https://docs.anthropic.com/en/docs/about-claude/pricing",
    checkedDate: CHECKED_DATE,
    notes: "5-min cache write 1.25x base input; cache read 0.05x base input.",
  },
  {
    id: "anthropic-claude-haiku-5-5",
    provider: "anthropic",
    displayName: "Claude Haiku 5.5",
    tier: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cacheWritePer1M: 0.125,
    cacheReadPer1M: 0.01,
    batchDiscountPct: 0.5,
    supportsCaching: true,
    supportsBatch: true,
    sourceUrl: "https://docs.anthropic.com/en/docs/about-claude/pricing",
    checkedDate: CHECKED_DATE,
    notes: "Standard rate for prompts <= 100K tokens ($0.50/$2.50 above 100K).",
  },

  // Google Gemini
  {
    id: "google-gemini-3-1-pro",
    provider: "google",
    displayName: "Gemini 3.1 Pro",
    tier: "flagship",
    inputPer1M: 2.0,
    outputPer1M: 12.0,
    cacheReadPer1M: 0.2,
    batchDiscountPct: 0.5,
    supportsCaching: true,
    supportsBatch: true,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedDate: CHECKED_DATE,
    notes: "Baseline <= 200K token tier; higher tier applies above 200K.",
  },
  {
    id: "google-gemini-3-8-flash",
    provider: "google",
    displayName: "Gemini 3.8 Flash",
    tier: "mid-tier",
    inputPer1M: 0.75,
    outputPer1M: 3.75,
    cacheReadPer1M: 0.0375,
    batchDiscountPct: 0.5,
    supportsCaching: true,
    supportsBatch: true,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedDate: CHECKED_DATE,
    notes: "Standard paid-tier Flash pricing; ~95% discount on cache reads.",
  },
  {
    id: "google-gemini-3-1-flash-lite",
    provider: "google",
    displayName: "Gemini 3.1 Flash-Lite",
    tier: "small",
    inputPer1M: 0.25,
    outputPer1M: 1.5,
    cacheReadPer1M: 0.0125,
    batchDiscountPct: 0.5,
    supportsCaching: true,
    supportsBatch: true,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedDate: CHECKED_DATE,
    notes: "High-volume, low-latency Flash-Lite class.",
  },

  // Mistral
  {
    id: "mistral-large-4",
    provider: "mistral",
    displayName: "Mistral Large 4",
    tier: "flagship",
    inputPer1M: 0.7,
    outputPer1M: 2.1,
    cacheReadPer1M: 0.07,
    batchDiscountPct: 0.5,
    supportsCaching: true,
    supportsBatch: true,
    sourceUrl: "https://mistral.ai/pricing",
    checkedDate: CHECKED_DATE,
    notes: "Base rate excluding regional data-residency surcharge (+10%).",
  },
  {
    id: "mistral-small-4",
    provider: "mistral",
    displayName: "Mistral Small 4",
    tier: "mid-tier",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheReadPer1M: 0.015,
    batchDiscountPct: 0.5,
    supportsCaching: true,
    supportsBatch: true,
    sourceUrl: "https://mistral.ai/pricing",
    checkedDate: CHECKED_DATE,
    notes: "Mid-tier generalist model (Mistral Medium 3.5 deprecated).",
  },
  {
    id: "mistral-ministral-3-3b",
    provider: "mistral",
    displayName: "Ministral 3 3B",
    tier: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.1,
    batchDiscountPct: 0.5,
    supportsCaching: false,
    supportsBatch: true,
    sourceUrl: "https://mistral.ai/pricing",
    checkedDate: CHECKED_DATE,
    notes: "Edge/lightweight class replacing retired Nemo direct-API SKU.",
  },

  // DeepSeek
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    displayName: "DeepSeek V4 Pro (peak)",
    tier: "flagship",
    inputPer1M: 1.32,
    outputPer1M: 3.96,
    cacheReadPer1M: 0.044,
    batchDiscountPct: 0,
    supportsCaching: true,
    supportsBatch: false,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedDate: CHECKED_DATE,
    notes: "Peak UTC pricing shown conservatively; off-peak rates are 50% lower.",
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    displayName: "DeepSeek V4.1 Flash (peak)",
    tier: "mid-tier",
    inputPer1M: 0.3,
    outputPer1M: 1.2,
    cacheReadPer1M: 0.006,
    batchDiscountPct: 0,
    supportsCaching: true,
    supportsBatch: false,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedDate: CHECKED_DATE,
    notes: "Peak UTC pricing; replaces legacy deepseek-chat alias.",
  },
  {
    id: "deepseek-flash-offpeak",
    provider: "deepseek",
    displayName: "DeepSeek V4.1 Flash (off-peak)",
    tier: "small",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheReadPer1M: 0.003,
    batchDiscountPct: 0,
    supportsCaching: true,
    supportsBatch: false,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedDate: CHECKED_DATE,
    notes:
      "Off-peak schedule pricing (no separate small/distill SKU on official API).",
  },

  // Hosted Open-Weight (Llama on Groq / Together)
  {
    id: "together-llama-3-1-405b",
    provider: "hosted_open_weight",
    displayName: "Llama 3.1 405B (Together)",
    tier: "flagship",
    inputPer1M: 3.5,
    outputPer1M: 3.5,
    batchDiscountPct: 0,
    supportsCaching: false,
    supportsBatch: false,
    sourceUrl: "https://www.together.ai/pricing",
    checkedDate: CHECKED_DATE,
    notes: "Reference serverless rate; verify quantization SKU before release.",
  },
  {
    id: "groq-llama-3-3-70b-versatile",
    provider: "hosted_open_weight",
    displayName: "Llama 3.3 70B Versatile (Groq)",
    tier: "mid-tier",
    inputPer1M: 0.59,
    outputPer1M: 0.79,
    batchDiscountPct: 0.5,
    supportsCaching: false,
    supportsBatch: true,
    sourceUrl: "https://console.groq.com/docs/models",
    checkedDate: CHECKED_DATE,
    notes:
      "Published benchmark rate; Groq production access may require enterprise plan.",
  },
  {
    id: "groq-llama-3-1-8b-instant",
    provider: "hosted_open_weight",
    displayName: "Llama 3.1 8B Instant (Groq)",
    tier: "small",
    inputPer1M: 0.05,
    outputPer1M: 0.08,
    batchDiscountPct: 0.5,
    supportsCaching: false,
    supportsBatch: true,
    sourceUrl: "https://console.groq.com/docs/models",
    checkedDate: CHECKED_DATE,
    notes:
      "Published benchmark rate; Groq production access may require enterprise plan.",
  },
] as const;

export function getModelById(id: string): ModelPricing | undefined {
  return MODELS.find((model) => model.id === id);
}

export function getModelsByProvider(provider: ProviderId): ModelPricing[] {
  return MODELS.filter((model) => model.provider === provider);
}

export function getModelsByTier(tier: ModelTier): ModelPricing[] {
  return MODELS.filter((model) => model.tier === tier);
}
