export type ProviderId = "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "hosted_open_weight";

export type ModelTier = "flagship" | "mid-tier" | "small";

export type QualityRequirement = "must_stay_frontier" | "good_enough" | "cheapest_that_works";

export type TaskType = "chat" | "classification_extraction" | "summarisation" | "code_generation" | "rag_qa" | "agentic_multi_step";

export interface ModelPricing {
  id: string;
  provider: string;
  model: string;
  tier: ModelTier;
  inputPer1M: number;
  outputPer1M: number;
  cachedWritePer1M: number | null;
  cachedReadPer1M: number | null;
  batchDiscountPct: number;
  supportsCaching: boolean;
  supportsBatch: boolean;
  sourceUrl: string;
  checkedDate: string;
}