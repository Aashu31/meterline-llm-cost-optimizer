import {
  METERLINE_COMMITTED_DISCOUNT_PCT,
  getModelById,
  getModelsByTier,
} from "@/data/models";
import {
  MODEL_TASK_TIERS,
  ROUTING_SPLIT_ASSUMPTIONS,
  getEligibleModels,
} from "@/data/tiers";
import type {
  LeverBreakdown,
  LeverKey,
  LineOptimizationResult,
  ModelAlternative,
  ModelPricing,
  QualityRequirement,
  SavingsTier,
  TaskType,
  WorkloadLineInput,
  WorkloadOptimizationResult,
} from "@/lib/cost-engine/types";

export type CostEngineErrorCode =
  | "UNKNOWN_MODEL"
  | "INVALID_NEGATIVE_VALUE"
  | "INVALID_NUMBER";

export class CostEngineError extends Error {
  readonly code: CostEngineErrorCode;
  readonly field?: string;

  constructor(code: CostEngineErrorCode, message: string, field?: string) {
    super(message);
    this.name = "CostEngineError";
    this.code = code;
    this.field = field;
  }
}

/**
 * Conservative minimum amortized write share for prompt caching when a provider
 * charges a cache-write premium (1 write per ~100 reads at steady state).
 * Low-volume workloads amortize over actual request count so a single request
 * never claims unamortized cache-read savings.
 */
const CACHE_WRITE_MIN_AMORTIZATION_SHARE = 0.01;

const HIGH_SAVINGS_THRESHOLD_USD = 1000;
const EFFICIENT_SAVINGS_THRESHOLD_USD = 50;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function assertFiniteNonNegative(value: number, field: string): void {
  if (!Number.isFinite(value)) {
    throw new CostEngineError(
      "INVALID_NUMBER",
      `${field} must be a finite number.`,
      field,
    );
  }
  if (value < 0) {
    throw new CostEngineError(
      "INVALID_NEGATIVE_VALUE",
      `${field} cannot be negative.`,
      field,
    );
  }
}

function assertFinite(value: number, field: string): void {
  if (!Number.isFinite(value)) {
    throw new CostEngineError(
      "INVALID_NUMBER",
      `${field} must be a finite number.`,
      field,
    );
  }
}

function computeStandardMonthlyUsd(
  model: ModelPricing,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): number {
  const inputTokensM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputTokensM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  return inputTokensM * model.inputPer1M + outputTokensM * model.outputPer1M;
}

function sortByCostAsc(
  candidates: readonly ModelPricing[],
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): Array<{ model: ModelPricing; monthlyCostUsd: number }> {
  return candidates
    .map((model) => ({
      model,
      monthlyCostUsd: computeStandardMonthlyUsd(
        model,
        requestsPerMonth,
        avgInputTokens,
        avgOutputTokens,
      ),
    }))
    .sort((a, b) => {
      if (a.monthlyCostUsd !== b.monthlyCostUsd) {
        return a.monthlyCostUsd - b.monthlyCostUsd;
      }
      return a.model.id.localeCompare(b.model.id);
    });
}

function buildTradeoffNote(
  candidate: ModelPricing,
  currentModel: ModelPricing,
  taskType: TaskType,
): string {
  const tierNote = MODEL_TASK_TIERS[taskType].tierNotes[candidate.tier];
  const features: string[] = [];
  if (candidate.supportsCaching) {
    features.push("caching");
  }
  if (candidate.supportsBatch) {
    features.push(`${Math.round(candidate.batchDiscountPct * 100)}% batch`);
  }
  const featureSuffix =
    features.length > 0 ? ` Supports ${features.join(" & ")}.` : "";

  if (candidate.id === currentModel.id) {
    return `Current model (${candidate.tier}). ${tierNote}${featureSuffix}`;
  }
  return `${candidate.tier} tier. ${tierNote}${featureSuffix}`;
}

function buildTopAlternatives(
  eligibleModels: readonly ModelPricing[],
  currentModel: ModelPricing,
  currentMonthlyUsd: number,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  taskType: TaskType,
): ModelAlternative[] {
  const seen = new Set<string>();
  const uniqueEligible: ModelPricing[] = [];

  for (const model of eligibleModels) {
    if (!seen.has(model.id)) {
      seen.add(model.id);
      uniqueEligible.push(model);
    }
  }

  return sortByCostAsc(
    uniqueEligible,
    requestsPerMonth,
    avgInputTokens,
    avgOutputTokens,
  )
    .slice(0, 3)
    .map(({ model, monthlyCostUsd }) => ({
      modelId: model.id,
      displayName: model.displayName,
      provider: model.provider,
      tier: model.tier,
      monthlyCostUsd,
      monthlySavingsUsd: Math.max(0, currentMonthlyUsd - monthlyCostUsd),
      tradeoffNote: buildTradeoffNote(model, currentModel, taskType),
    }));
}

function computeCachingSavingsUsd(
  activeModel: ModelPricing,
  requestsPerMonth: number,
  avgInputTokens: number,
  repeatedPrefixRatio: number,
  runningCostUsd: number,
): number {
  if (
    !activeModel.supportsCaching ||
    activeModel.cacheReadPer1M === undefined ||
    repeatedPrefixRatio <= 0 ||
    requestsPerMonth <= 0 ||
    avgInputTokens <= 0
  ) {
    return 0;
  }

  const cachedInputTokensM =
    ((requestsPerMonth * avgInputTokens) / 1_000_000) * repeatedPrefixRatio;

  const effectiveCacheRatePer1M =
    activeModel.cacheWritePer1M !== undefined
      ? (() => {
          const writeShare = Math.max(
            1 / requestsPerMonth,
            CACHE_WRITE_MIN_AMORTIZATION_SHARE,
          );
          return (
            activeModel.cacheReadPer1M * (1 - writeShare) +
            activeModel.cacheWritePer1M * writeShare
          );
        })()
      : activeModel.cacheReadPer1M;

  const rawSavings =
    cachedInputTokensM * (activeModel.inputPer1M - effectiveCacheRatePer1M);
  return clamp(rawSavings, 0, runningCostUsd);
}

function classifySavingsTier(monthlySavingsUsd: number): SavingsTier {
  if (monthlySavingsUsd > HIGH_SAVINGS_THRESHOLD_USD) {
    return "high";
  }
  if (monthlySavingsUsd < EFFICIENT_SAVINGS_THRESHOLD_USD) {
    return "efficient";
  }
  return "moderate";
}

function buildRecommendationReason(
  currentModel: ModelPricing,
  activeModel: ModelPricing,
  qualityRequirement: QualityRequirement,
  leversApplied: readonly LeverKey[],
): string {
  const qualityLabel =
    qualityRequirement === "must_stay_frontier"
      ? "staying on frontier tier"
      : qualityRequirement === "good_enough"
        ? "targeting balanced mid-tier quality"
        : "targeting the cheapest viable tier";

  const modelPhrase =
    activeModel.id === currentModel.id
      ? `Kept ${activeModel.displayName} (${activeModel.tier})`
      : `Switched from ${currentModel.displayName} to ${activeModel.displayName} (${activeModel.tier})`;

  if (leversApplied.length === 0) {
    return `${modelPhrase} while ${qualityLabel}; no further deterministic levers applied.`;
  }

  const leverNames: Record<LeverKey, string> = {
    downgrade: "model downgrade",
    caching: "prompt caching",
    batch: "batch pricing",
    routing: "easy-request routing",
    committed_discount: "Meterline 20% committed discount",
  };

  const appliedList = leversApplied.map((key) => leverNames[key]).join(", ");
  return `${modelPhrase} while ${qualityLabel}, then applied ${appliedList} sequentially.`;
}

/**
 * Deterministically optimize a single workload line using the strict
 * sequential lever pipeline:
 * 1. Baseline list spend (current model)
 * 2. Model downgrade (switch active model to cheapest eligible)
 * 3. Prompt caching (on post-downgrade active model)
 * 4. Batch pricing (on remaining post-caching cost)
 * 5. Routing split (on remaining cost when active model is not small and allowed)
 * 6. Meterline committed discount (20% strictly on remaining post-lever spend)
 */
export function optimizeLine(input: WorkloadLineInput): LineOptimizationResult {
  assertFiniteNonNegative(input.requestsPerMonth, "requestsPerMonth");
  assertFiniteNonNegative(input.avgInputTokens, "avgInputTokens");
  assertFiniteNonNegative(input.avgOutputTokens, "avgOutputTokens");
  assertFinite(input.repeatedPrefixPct, "repeatedPrefixPct");
  assertFinite(input.batchablePct, "batchablePct");

  const currentModel = getModelById(input.modelId);
  if (!currentModel) {
    throw new CostEngineError(
      "UNKNOWN_MODEL",
      `Unknown modelId: "${input.modelId}".`,
      "modelId",
    );
  }

  const repeatedPrefixRatio = clamp(input.repeatedPrefixPct, 0, 100) / 100;
  const batchableRatio = clamp(input.batchablePct, 0, 100) / 100;

  const eligibleModels = getEligibleModels(
    input.taskType,
    input.qualityRequirement,
  );
  const topAlternatives = buildTopAlternatives(
    eligibleModels,
    currentModel,
    0,
    input.requestsPerMonth,
    input.avgInputTokens,
    input.avgOutputTokens,
    input.taskType,
  );

  if (input.requestsPerMonth === 0) {
    const emptyLevers: LeverBreakdown = {
      downgradeUsd: 0,
      cachingUsd: 0,
      batchUsd: 0,
      routingUsd: 0,
      committedDiscountUsd: 0,
    };

    return {
      lineId: input.id,
      currentMonthlyUsd: 0,
      optimizedMonthlyUsd: 0,
      monthlySavingsUsd: 0,
      annualSavingsUsd: 0,
      recommendedModelId: currentModel.id,
      recommendationReason:
        "Zero monthly requests; estimated baseline and optimized spend are $0.",
      leverOrderApplied: [],
      levers: emptyLevers,
      topAlternatives,
      isAlreadyEfficient: true,
    };
  }

  // 1. Baseline spend (computed once on the current model at standard rates).
  const currentMonthlyUsd = computeStandardMonthlyUsd(
    currentModel,
    input.requestsPerMonth,
    input.avgInputTokens,
    input.avgOutputTokens,
  );
  let runningCostUsd = currentMonthlyUsd;
  let activeModel: ModelPricing = currentModel;
  const leverOrderApplied: LeverKey[] = [];

  // 2. Model downgrade (switch active model to cheapest eligible if cheaper).
  let downgradeUsd = 0;
  const rankedEligible = sortByCostAsc(
    eligibleModels,
    input.requestsPerMonth,
    input.avgInputTokens,
    input.avgOutputTokens,
  );
  const cheapestEligible = rankedEligible[0];
  if (cheapestEligible && cheapestEligible.monthlyCostUsd < currentMonthlyUsd) {
    downgradeUsd = currentMonthlyUsd - cheapestEligible.monthlyCostUsd;
    activeModel = cheapestEligible.model;
    runningCostUsd = cheapestEligible.monthlyCostUsd;
    leverOrderApplied.push("downgrade");
  }

  // 3. Prompt caching on the post-downgrade active model only.
  const cachingUsd = computeCachingSavingsUsd(
    activeModel,
    input.requestsPerMonth,
    input.avgInputTokens,
    repeatedPrefixRatio,
    runningCostUsd,
  );
  if (cachingUsd > 0) {
    runningCostUsd -= cachingUsd;
    leverOrderApplied.push("caching");
  }

  // 4. Batch pricing on the remaining post-caching cost.
  let batchUsd = 0;
  if (
    activeModel.supportsBatch &&
    activeModel.batchDiscountPct > 0 &&
    batchableRatio > 0 &&
    runningCostUsd > 0
  ) {
    batchUsd = clamp(
      runningCostUsd * batchableRatio * activeModel.batchDiscountPct,
      0,
      runningCostUsd,
    );
    if (batchUsd > 0) {
      runningCostUsd -= batchUsd;
      leverOrderApplied.push("batch");
    }
  }

  // 5. Routing split on remaining cost when active model is flagship/mid-tier
  //    and routing to a cheaper small model is allowed (suppressed for must_stay_frontier
  //    per MODEL_TIERS.md §1).
  let routingUsd = 0;
  if (
    input.qualityRequirement !== "must_stay_frontier" &&
    (activeModel.tier === "flagship" || activeModel.tier === "mid-tier") &&
    runningCostUsd > 0
  ) {
    const smallModels = getModelsByTier("small");
    const cheapestSmall = sortByCostAsc(
      smallModels,
      input.requestsPerMonth,
      input.avgInputTokens,
      input.avgOutputTokens,
    )[0];
    const activeListUsd = computeStandardMonthlyUsd(
      activeModel,
      input.requestsPerMonth,
      input.avgInputTokens,
      input.avgOutputTokens,
    );

    if (
      cheapestSmall &&
      activeListUsd > 0 &&
      cheapestSmall.monthlyCostUsd < activeListUsd
    ) {
      const easyShare = ROUTING_SPLIT_ASSUMPTIONS[input.taskType].easyShare;
      const relativeSavings =
        (activeListUsd - cheapestSmall.monthlyCostUsd) / activeListUsd;
      routingUsd = clamp(
        runningCostUsd * easyShare * relativeSavings,
        0,
        runningCostUsd,
      );
      if (routingUsd > 0) {
        runningCostUsd -= routingUsd;
        leverOrderApplied.push("routing");
      }
    }
  }

  // 6. Meterline committed discount strictly on remaining post-lever list spend.
  const committedDiscountUsd = clamp(
    runningCostUsd * METERLINE_COMMITTED_DISCOUNT_PCT,
    0,
    runningCostUsd,
  );
  if (committedDiscountUsd > 0) {
    runningCostUsd -= committedDiscountUsd;
    leverOrderApplied.push("committed_discount");
  }

  const optimizedMonthlyUsd = Math.max(0, runningCostUsd);
  const monthlySavingsUsd = Math.max(
    0,
    currentMonthlyUsd - optimizedMonthlyUsd,
  );
  const annualSavingsUsd = monthlySavingsUsd * 12;

  const levers: LeverBreakdown = {
    downgradeUsd,
    cachingUsd,
    batchUsd,
    routingUsd,
    committedDiscountUsd,
  };

  return {
    lineId: input.id,
    currentMonthlyUsd,
    optimizedMonthlyUsd,
    monthlySavingsUsd,
    annualSavingsUsd,
    recommendedModelId: activeModel.id,
    recommendationReason: buildRecommendationReason(
      currentModel,
      activeModel,
      input.qualityRequirement,
      leverOrderApplied,
    ),
    leverOrderApplied,
    levers,
    topAlternatives: buildTopAlternatives(
      eligibleModels,
      currentModel,
      currentMonthlyUsd,
      input.requestsPerMonth,
      input.avgInputTokens,
      input.avgOutputTokens,
      input.taskType,
    ),
    isAlreadyEfficient: monthlySavingsUsd < EFFICIENT_SAVINGS_THRESHOLD_USD,
  };
}

/**
 * Deterministically optimize a collection of workload lines and aggregate
 * totals and lever breakdowns without double-counting.
 */
export function optimizeWorkload(
  lines: readonly WorkloadLineInput[],
): WorkloadOptimizationResult {
  const lineResults = lines.map((line) => optimizeLine(line));

  const levers: LeverBreakdown = {
    downgradeUsd: 0,
    cachingUsd: 0,
    batchUsd: 0,
    routingUsd: 0,
    committedDiscountUsd: 0,
  };

  let currentMonthlyUsd = 0;
  let optimizedMonthlyUsd = 0;

  for (const result of lineResults) {
    currentMonthlyUsd += result.currentMonthlyUsd;
    optimizedMonthlyUsd += result.optimizedMonthlyUsd;
    levers.downgradeUsd += result.levers.downgradeUsd;
    levers.cachingUsd += result.levers.cachingUsd;
    levers.batchUsd += result.levers.batchUsd;
    levers.routingUsd += result.levers.routingUsd;
    levers.committedDiscountUsd += result.levers.committedDiscountUsd;
  }

  const monthlySavingsUsd = Math.max(
    0,
    currentMonthlyUsd - optimizedMonthlyUsd,
  );
  const annualSavingsUsd = monthlySavingsUsd * 12;

  return {
    currentMonthlyUsd,
    optimizedMonthlyUsd,
    monthlySavingsUsd,
    annualSavingsUsd,
    levers,
    lines: lineResults,
    savingsTier: classifySavingsTier(monthlySavingsUsd),
  };
}
