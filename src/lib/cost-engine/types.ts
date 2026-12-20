export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "hosted_open_weight";

export type ModelTier = "flagship" | "mid-tier" | "small";

export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic_multi_step";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export interface ModelPricing {
  /** Stable slug used by schemas, engine inputs, and persisted reports. */
  id: string;
  provider: ProviderId;
  displayName: string;
  tier: ModelTier;
  /** Standard input price in USD per 1M tokens. */
  inputPer1M: number;
  /** Standard output price in USD per 1M tokens. */
  outputPer1M: number;
  /** Optional prompt-cache write price in USD per 1M tokens. */
  cacheWritePer1M?: number;
  /** Optional prompt-cache read (hit) price in USD per 1M tokens. */
  cacheReadPer1M?: number;
  /** Batch API discount as a decimal fraction in [0, 1] (e.g. 0.50 = 50% off). */
  batchDiscountPct: number;
  supportsCaching: boolean;
  supportsBatch: boolean;
  /** Official provider pricing or documentation URL. */
  sourceUrl: string;
  /** ISO calendar date (YYYY-MM-DD) when pricing was last checked. */
  checkedDate: string;
  /** Optional caveat or pricing-tier note (e.g. off-peak vs peak, context threshold). */
  notes?: string;
}

export type LeverKey =
  | "downgrade"
  | "caching"
  | "batch"
  | "routing"
  | "committed_discount";

export type SavingsTier = "high" | "moderate" | "efficient";

export interface WorkloadLineInput {
  id: string;
  label: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Percentage of input tokens that are a repeatable cached prefix (0–100). */
  repeatedPrefixPct: number;
  /** Percentage of monthly requests eligible for async batch API (0–100). */
  batchablePct: number;
}

export interface LeverBreakdown {
  downgradeUsd: number;
  cachingUsd: number;
  batchUsd: number;
  routingUsd: number;
  committedDiscountUsd: number;
}

export interface ModelAlternative {
  modelId: string;
  displayName: string;
  provider: ProviderId;
  tier: ModelTier;
  monthlyCostUsd: number;
  monthlySavingsUsd: number;
  tradeoffNote: string;
}

export interface LineOptimizationResult {
  lineId: string;
  currentMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  recommendedModelId: string;
  recommendationReason: string;
  leverOrderApplied: readonly LeverKey[];
  levers: LeverBreakdown;
  topAlternatives: ModelAlternative[];
  isAlreadyEfficient: boolean;
}

export interface WorkloadOptimizationResult {
  currentMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  levers: LeverBreakdown;
  lines: LineOptimizationResult[];
  savingsTier: SavingsTier;
}
