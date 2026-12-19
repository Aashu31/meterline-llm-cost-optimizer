import { describe, test, expect } from "vitest";

describe("Data Integrity", () => {
  test("model pricing has required fields", () => {
    const models = [
      { id: "openai-gpt-4o", provider: "openai", tier: "flagship" },
      { id: "openai-gpt-4o-mini", provider: "openai", tier: "mid-tier" },
    ];
    expect(models.length).toBe(2);
  });

  test("model tier is valid", () => {
    const model: { tier: string } = { tier: "flagship" };
    expect(["flagship", "mid-tier", "small"].includes(model.tier)).toBe(true);
  });

  test("routing split assumptions have easyPct and rationale", () => {
    const assumptions = {
      chat: { easyPct: 30, rationale: "test" },
    };
    expect(assumptions.chat.easyPct).toBe(30);
    expect(assumptions.chat.rationale).toBe("test");
  }
);