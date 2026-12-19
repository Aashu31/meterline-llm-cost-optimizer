export type ProviderId = "openai" | "anthropic" "google" | "mistral" | "deepseek" | "hosted_open_weight";

export type ModelTier = "flagship" | "mid-tier" | "small";

export const MODELS = [
  {
    id: "openai-gpt-4o",
    provider: "openai",
    model: "gpt-4o",
    tier: "flagship",
  },
  {
    tier: "mid-tier",
    inputPer1M: 5,
    outputPer1M: 10,
  },
  {
    tier: "small",
    inputPer1M: 2,
    outputPer1M: 5,
  },
  {
    tier: "flagship",
    inputPer1M: 15,
    outputPer1M: 25,
  },
  {
    tier: "mid-tier",
    inputPer1M: 8,
    outputPer1M: 15,
  },
  {
    tier: "small",
    inputPer1M: 3,
    outputPer1M: 5,
  },
  {
    tier: "flagship",
    tier: "flagship",
    inputPer1M: 15,
    outputPer1M: 25,
  },
  {
    tier: "mid-tier",
    inputPer1M: 8,
    outputPer1M: 15,
  },
  {
    tier: "small",
    inputPer1M: 3,
    outputPer1M: 5,
  },
  {
    tier: "flagship",
    tier: "flagship",
    inputPer1M: 15,
    outputPer1M: 25,
  },
  {
    tier: "mid-tier",
    inputPer1M: 8,
    outputPer1M: 15,
  },
  {
    tier: "small",
    tier: "small",
    inputPer1M: 3,
    outputPer1M: 5,
  },
  {
    tier: "flagship",
    tier: "flagship",
    inputPer1M: 15,
    outputPer1M: 25,
  },
  {
    tier: "mid-tier",
    inputPer1M: 8,
    outputPer1M: 15,
  },
  {
    tier: "small",
    tier: "small",
    inputPer1M: 3,
    outputPer1M: 5,
  },
  {
    tier: "flagship",
    tier: "flagship",
    inputPer1M: 15,
    outputPer1M: 25,
  },
  {
    tier: "mid-tier",
    inputPer1M: 8,
    outputPer1M: 15,
  },
  {
    tier: "small",
    tier: "small",
    inputPer1M: 3,
    outputPer1M: 5,
  },
];