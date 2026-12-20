import { describe, expect, it } from "vitest";
import {
  MODELS,
  PROVIDER_IDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  getModelById,
  getModelsByProvider,
  getModelsByTier,
} from "@/data/models";
import {
  MODEL_TASK_TIERS,
  ROUTING_SPLIT_ASSUMPTIONS,
  getEligibleModels,
} from "@/data/tiers";
import type { ModelTier } from "@/lib/cost-engine/types";

const REQUIRED_TIERS: readonly ModelTier[] = ["flagship", "mid-tier", "small"];

describe("Model pricing registry integrity", () => {
  it("includes all 6 required providers with flagship, mid-tier, and small models", () => {
    expect(PROVIDER_IDS).toHaveLength(6);
    expect(MODELS.length).toBeGreaterThanOrEqual(18);

    for (const provider of PROVIDER_IDS) {
      const providerModels = getModelsByProvider(provider);
      expect(
        providerModels.length,
        `Expected >= 3 models for provider ${provider}`,
      ).toBeGreaterThanOrEqual(3);

      for (const tier of REQUIRED_TIERS) {
        const match = providerModels.filter((model) => model.tier === tier);
        expect(
          match.length,
          `Expected at least one ${tier} model for provider ${provider}`,
        ).toBeGreaterThanOrEqual(1);
      }
    }

    for (const tier of REQUIRED_TIERS) {
      expect(getModelsByTier(tier).length).toBeGreaterThanOrEqual(6);
    }
  });

  it("has unique model IDs", () => {
    const ids = MODELS.map((model) => model.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has non-negative prices, valid sourceUrl, and non-empty checkedDate", () => {
    for (const model of MODELS) {
      expect(model.inputPer1M).toBeGreaterThanOrEqual(0);
      expect(model.outputPer1M).toBeGreaterThanOrEqual(0);
      expect(model.batchDiscountPct).toBeGreaterThanOrEqual(0);
      expect(model.batchDiscountPct).toBeLessThanOrEqual(1);

      if (model.cacheWritePer1M !== undefined) {
        expect(model.cacheWritePer1M).toBeGreaterThanOrEqual(0);
      }
      if (model.cacheReadPer1M !== undefined) {
        expect(model.cacheReadPer1M).toBeGreaterThanOrEqual(0);
      }

      if (model.supportsCaching) {
        expect(
          model.cacheReadPer1M,
          `Caching-enabled model ${model.id} must define cacheReadPer1M`,
        ).toBeDefined();
      }
      if (model.supportsBatch) {
        expect(
          model.batchDiscountPct,
          `Batch-enabled model ${model.id} must have batchDiscountPct > 0`,
        ).toBeGreaterThan(0);
      }

      expect(() => new URL(model.sourceUrl)).not.toThrow();
      expect(model.sourceUrl.startsWith("https://")).toBe(true);
      expect(model.checkedDate.trim().length).toBeGreaterThan(0);
      expect(model.checkedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("resolves valid and unknown IDs via getModelById", () => {
    const sample = MODELS[0];
    expect(getModelById(sample.id)).toEqual(sample);
    expect(getModelById("non-existent-model-id")).toBeUndefined();
    expect(getModelById("")).toBeUndefined();
  });
});

describe("Quality tiers and routing assumptions integrity", () => {
  it("defines tier matrix and routing split for every task type", () => {
    expect(TASK_TYPES).toHaveLength(6);
    expect(QUALITY_REQUIREMENTS).toHaveLength(3);

    for (const task of TASK_TYPES) {
      expect(MODEL_TASK_TIERS[task.value]).toBeDefined();
      const split = ROUTING_SPLIT_ASSUMPTIONS[task.value];
      expect(split).toBeDefined();
      expect(split.easyShare).toBeGreaterThanOrEqual(0);
      expect(split.easyShare).toBeLessThanOrEqual(1);
      expect(split.rationale.trim().length).toBeGreaterThan(0);
    }
  });

  it("returns at least one eligible model for every taskType x qualityRequirement", () => {
    for (const task of TASK_TYPES) {
      for (const quality of QUALITY_REQUIREMENTS) {
        const eligible = getEligibleModels(task.value, quality.value);
        expect(
          eligible.length,
          `Expected >= 1 eligible model for ${task.value} x ${quality.value}`,
        ).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
