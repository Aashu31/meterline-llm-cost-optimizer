export const MODEL_TASK_TIERS: Record<string, { tier: string; rationale: string }> = {
  chat: {
    tier1: "flagship",
    tier2: "mid-tier",
    tier3: "small",
    rationale: "Chat: Nuanced/multi-turn, brand-critical, long-context reasoning",
  },
  classification_extraction: {
    tier1: "flagship",
    tier2: "mid-tier",
    tier3: "small",
    rationale: "Ambiguous schemas, strict JSON fidelity critical",
  },
  summarisation: {
    tier1: "flagship",
    tier2: "mid-tier",
    tier3: "small",
    rationale: "Long-document, high-stakes executive summaries",
  },
  code_generation: {
    tier1: "flagship",
    tier2: "mid-tier",
    tier3: "small",
    rationale: "Complex/multi-file correctness-critical code",
  },
  rag_qa: {
    tier1: "flagship",
    tier2: "mid-tier",
    tier3: "small",
    rationale: "Synthesis-heavy answers over retrieved context",
  },
  agentic_multi_step: {
    tier1: "flagship",
    tier2: "mid-tier",
    tier3: "small",
    rationale: "Planning, tool-use, error-recovery steps",
  },
};

export const RoutingSplitAssumptions = {
  easyPct: 30,
  rationale: "30% easy (cheap leg) / 70% hard (primary target), sum=100%"
};