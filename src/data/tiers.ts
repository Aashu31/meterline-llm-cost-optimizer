import { MODELS } from "@/data/models";
import type {
  ModelPricing,
  ModelTier,
  QualityRequirement,
  TaskType,
} from "@/lib/cost-engine/types";

export interface TaskTierSpec {
  /** Eligible model tiers for each quality requirement on this task type. */
  readonly tiersByQuality: Readonly<
    Record<QualityRequirement, readonly ModelTier[]>
  >;
  /** Guidance matching MODEL_TIERS.md §2 matrix. */
  readonly tierNotes: Readonly<Record<ModelTier, string>>;
  readonly notes: string;
}

/**
 * Deterministic task-type quality tier matrix matching MODEL_TIERS.md §1–§2.
 * Quality requirement gates tier selection (never modifies prices).
 */
export const MODEL_TASK_TIERS: Readonly<Record<TaskType, TaskTierSpec>> = {
  chat: {
    tiersByQuality: {
      must_stay_frontier: ["flagship"],
      good_enough: ["mid-tier"],
      cheapest_that_works: ["small"],
    },
    tierNotes: {
      flagship: "Nuanced/multi-turn, brand-critical, long-context reasoning.",
      "mid-tier": "General support and assistant chat (default target).",
      small: "Short FAQs, greetings, and easy intents.",
    },
    notes: "Start Tier 2; escalate only the hard slice via routing.",
  },
  classification_extraction: {
    tiersByQuality: {
      must_stay_frontier: ["flagship"],
      good_enough: ["mid-tier"],
      cheapest_that_works: ["small"],
    },
    tierNotes: {
      flagship: "Ambiguous schemas where strict JSON fidelity is critical.",
      "mid-tier": "Standard extraction and classification at volume.",
      small: "High-volume labels and routing pre-screen.",
    },
    notes: "Often Tier 3-viable; validate output format before downgrading.",
  },
  summarisation: {
    tiersByQuality: {
      must_stay_frontier: ["flagship"],
      good_enough: ["mid-tier"],
      cheapest_that_works: ["small"],
    },
    tierNotes: {
      flagship: "Long-document, high-stakes executive summaries.",
      "mid-tier": "Routine meeting and document summaries.",
      small: "Short-snippet digests and internal drafts.",
    },
    notes: "Source length matters more than tier label; check context window.",
  },
  code_generation: {
    tiersByQuality: {
      must_stay_frontier: ["flagship"],
      good_enough: ["mid-tier"],
      cheapest_that_works: ["small"],
    },
    tierNotes: {
      flagship: "Complex, multi-file correctness-critical code.",
      "mid-tier": "Routine functions, boilerplate, and refactors.",
      small: "Trivial snippets and test-data generation.",
    },
    notes:
      "Verify with tests; never auto-downgrade correctness-critical paths on must_stay_frontier.",
  },
  rag_qa: {
    tiersByQuality: {
      must_stay_frontier: ["flagship"],
      good_enough: ["mid-tier"],
      cheapest_that_works: ["small"],
    },
    tierNotes: {
      flagship: "Synthesis-heavy answers over retrieved context.",
      "mid-tier": "Standard grounded Q&A with citations.",
      small: "Retrieval triage, query rewriting, and easy lookups.",
    },
    notes:
      "Tier 2 default; Tier 1 only when synthesis (not retrieval) is the bottleneck.",
  },
  agentic_multi_step: {
    tiersByQuality: {
      must_stay_frontier: ["flagship"],
      good_enough: ["mid-tier"],
      cheapest_that_works: ["small"],
    },
    tierNotes: {
      flagship: "Planning, tool use, and error-recovery steps.",
      "mid-tier": "Single-step tool calls and routine sub-tasks.",
      small: "Step classification and trivial sub-tasks.",
    },
    notes:
      "Hardest to downgrade safely; route easy sub-steps cheap and keep planning frontier.",
  },
} as const;

export interface RoutingSplitAssumption {
  /** Share of monthly requests considered "easy" and routable to the cheap leg [0, 1]. */
  readonly easyShare: number;
  readonly rationale: string;
}

/**
 * Default easy-vs-hard routing split assumptions per task type.
 * Baseline conservative default is 30% easy / 70% hard per MODEL_TIERS.md §4.1
 * (keeps majority on the primary target to avoid overstating savings).
 */
export const ROUTING_SPLIT_ASSUMPTIONS: Readonly<
  Record<TaskType, RoutingSplitAssumption>
> = {
  chat: {
    easyShare: 0.3,
    rationale:
      "Conservative default (30% easy FAQs/greetings, 70% harder multi-turn chat).",
  },
  classification_extraction: {
    easyShare: 0.3,
    rationale:
      "Conservative default (30% clear-cut labels routed cheap, 70% primary target).",
  },
  summarisation: {
    easyShare: 0.3,
    rationale:
      "Conservative default (30% short digests routed cheap, 70% longer docs primary).",
  },
  code_generation: {
    easyShare: 0.3,
    rationale:
      "Conservative default (30% boilerplate/snippets cheap, 70% complex code primary).",
  },
  rag_qa: {
    easyShare: 0.3,
    rationale:
      "Conservative default (30% simple lookups/re-writes cheap, 70% synthesis primary).",
  },
  agentic_multi_step: {
    easyShare: 0.3,
    rationale:
      "Conservative default (30% trivial sub-steps cheap, 70% planning/tool use primary).",
  },
} as const;

export function getEligibleModels(
  taskType: TaskType,
  quality: QualityRequirement,
): ModelPricing[] {
  const allowedTiers = MODEL_TASK_TIERS[taskType].tiersByQuality[quality];
  return MODELS.filter((model) => allowedTiers.includes(model.tier));
}
