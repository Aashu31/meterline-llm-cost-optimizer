import { describe, expect, it } from "vitest";
import { workloadFormSchema } from "@/lib/validation/workload";

function validLine(overrides: Record<string, unknown> = {}) {
  return {
    id: "line-1",
    label: "Support chat",
    provider: "openai",
    modelId: "openai-gpt-4o",
    requestsPerMonth: 150_000,
    avgInputTokens: 1_200,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 50,
    batchablePct: 20,
    ...overrides,
  };
}

describe("workloadFormSchema validation", () => {
  it("accepts a valid single-line and multi-line workload with optional inferredFields", () => {
    const res = workloadFormSchema.safeParse({
      lines: [
        validLine({ inferredFields: { avgOutputTokens: true, label: false } }),
        validLine({
          id: "line-2",
          provider: "anthropic",
          modelId: "anthropic-claude-opus-5-5",
          taskType: "summarisation",
        }),
      ],
    });
    expect(res.success).toBe(true);
  });

  it("rejects empty workload lines array", () => {
    const res = workloadFormSchema.safeParse({ lines: [] });
    expect(res.success).toBe(false);
  });

  it("rejects negative numbers and non-integer token/request counts", () => {
    expect(
      workloadFormSchema.safeParse({
        lines: [validLine({ requestsPerMonth: -1 })],
      }).success,
    ).toBe(false);
    expect(
      workloadFormSchema.safeParse({
        lines: [validLine({ avgInputTokens: 100.5 })],
      }).success,
    ).toBe(false);
    expect(
      workloadFormSchema.safeParse({
        lines: [validLine({ avgOutputTokens: -10 })],
      }).success,
    ).toBe(false);
  });

  it("rejects percentages outside 0..100", () => {
    expect(
      workloadFormSchema.safeParse({
        lines: [validLine({ repeatedPrefixPct: 101 })],
      }).success,
    ).toBe(false);
    expect(
      workloadFormSchema.safeParse({
        lines: [validLine({ batchablePct: -5 })],
      }).success,
    ).toBe(false);
  });

  it("rejects unknown modelId and mismatched provider/modelId pair", () => {
    expect(
      workloadFormSchema.safeParse({
        lines: [validLine({ modelId: "hallucinated-gpt-99" })],
      }).success,
    ).toBe(false);
    expect(
      workloadFormSchema.safeParse({
        lines: [
          validLine({
            provider: "anthropic",
            modelId: "openai-gpt-4o",
          }),
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects more than 20 lines", () => {
    const lines = Array.from({ length: 21 }, (_, idx) =>
      validLine({ id: `line-${idx + 1}` }),
    );
    expect(workloadFormSchema.safeParse({ lines }).success).toBe(false);
  });
});
