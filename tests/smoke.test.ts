import { describe, expect, it } from "vitest";
import { METERLINE_COMMITTED_DISCOUNT_PCT, MODELS } from "@/data/models";

describe("Phase 1 smoke test", () => {
  it("loads the model registry and committed discount constant", () => {
    expect(MODELS.length).toBeGreaterThanOrEqual(18);
    expect(METERLINE_COMMITTED_DISCOUNT_PCT).toBe(0.2);
  });
});
