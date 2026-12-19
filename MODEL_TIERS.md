# Model Tiers — Meterline LLM Cost Optimizer

> **Location:** Repository root (`/MODEL_TIERS.md`)  
> **Status:** Draft — **no benchmark score verified yet**  
> **Companions:** `PRICING_SOURCES.md` (source of truth for the model lineup), `docs/TRD.md` §2.1 (`ModelTier`, `PricingEntry`), `docs/BACKEND_SCHEMA.md` (`QualityTierSchema`, `TaskTypeSchema`)  
> **Rule:** Every model below must match `PRICING_SOURCES.md` exactly. Do NOT invent benchmark scores — replace every `[VERIFY_BENCHMARK_URL]` and `[SCORE_TBD]` with a cited public source and score before submission. Model IDs carry `[VERIFY_MODEL_ID]` until confirmed.

## 1. Tier Definitions

Engine tiers (`ModelTier` in `docs/TRD.md`) map 1:1 to the user-facing tiers:

| User-facing tier | Engine `tier` | Meaning | Typical use | User quality requirement |
|---|---|---|---|---|
| **Tier 1 (Frontier)** | `flagship` | Highest-capability class in each provider's lineup. Default when quality risk is unacceptable. | Hard reasoning, complex agentic steps, premium chat, difficult code | `must stay frontier` → backend `qualityTier: "high"` |
| **Tier 2 (Mid-Tier / Balanced)** | `mid` | Balanced capability / cost / latency. The default optimization target for most workloads. | General chat, RAG, summarisation, routine code | `good enough is fine` → backend `qualityTier: "balanced"` (default) |
| **Tier 3 (Small / Fast)** | `small` | Cheapest/fastest viable class. Used for easy/high-volume traffic and as the routing "cheap" leg. | Classification, extraction, short summarisation, easy routing slice | `cheapest that works` → backend `qualityTier: "cost_sensitive"` |

**How quality requirement gates the engine (deterministic, no LLM judgment):**
- `must stay frontier` (`high`): downgrade lever is **not** auto-applied (target model stays Tier 1); routing to a cheaper tier is suppressed unless the user explicitly enables a routing override. Reason is recorded in the lever `reason`.
- `good enough is fine` (`balanced`): one-step downgrade to Tier 2 is the default optimization candidate when latency allows; Tier 3 is used as the routing cheap leg.
- `cheapest that works` (`cost_sensitive`): downgrade toward Tier 3 is eligible (subject to `latencyTolerance`); user is shown the quality trade-off note and must explicitly click Calculate.
- Independent guardrail (all quality levels): `latencyTolerance: "low"` blocks auto-downgrade/routing to a higher-latency tier (TRD §2.3). Task type and quality never change prices — they only select *which* `PricingEntry` the engine prices.

**Locked lineup (must match `PRICING_SOURCES.md` verbatim):**

| Provider (`Provider` enum) | Tier 1 — Frontier (`flagship`) | Tier 2 — Mid (`mid`) | Tier 3 — Small (`small`) |
|---|---|---|---|
| OpenAI (`openai`) | GPT-4o class (flagship) [VERIFY_MODEL_ID] | GPT-4o-mini class (mid) [VERIFY_MODEL_ID] | Nano/mini class (small) [VERIFY_MODEL_ID] |
| Anthropic (`anthropic`) | Claude flagship class [VERIFY_MODEL_ID] | Claude Sonnet-class (mid) [VERIFY_MODEL_ID] | Claude Haiku-class (small) [VERIFY_MODEL_ID] |
| Google Gemini (`google`) | Gemini Pro class (flagship) [VERIFY_MODEL_ID] | Gemini Flash class (mid) [VERIFY_MODEL_ID] | Gemini Flash-Lite class (small) [VERIFY_MODEL_ID] |
| Mistral (`mistral`) | Mistral Large class (flagship) [VERIFY_MODEL_ID] | Mistral Medium class (mid) [VERIFY_MODEL_ID] | Mistral Small/Nemo-small class (small) [VERIFY_MODEL_ID] |
| DeepSeek (`deepseek`) | DeepSeek flagship class [VERIFY_MODEL_ID] | DeepSeek mid class [VERIFY_MODEL_ID] | DeepSeek small/distill class [VERIFY_MODEL_ID] |
| Hosted Open-Weight (`hosted_open_weight`) | Llama 3.x flagship class via Groq/Together [VERIFY_MODEL_ID + VERIFY host] | Llama 3.x mid class via Groq/Together [VERIFY_MODEL_ID + VERIFY host] | Llama 3.x small class via Groq/Together [VERIFY_MODEL_ID + VERIFY host] |

## 2. Task-Type Quality Tier Matrix

Engine `taskType` values (`docs/BACKEND_SCHEMA.md`): `chat_support`, `rag_knowledge`, `summarization`, `extraction_classification`, `coding_agent`, `other`. The six required task types below map onto those values (see Judgment Notes §4 for the Code/Agentic sharing `coding_agent`).

| Task type (required) | Engine `taskType` | Tier 1 (Frontier) — when needed | Tier 2 (Mid) — default target | Tier 3 (Small) — cheapest viable | Notes |
|---|---|---|---|---|---|
| **Chat** | `chat_support` | Nuanced/multi-turn, brand-critical, long-context reasoning | General support & assistant chat | Short FAQs, greetings, easy intents | Start Tier 2; escalate only hard slice via routing (§4) |
| **Classification / Extraction** | `extraction_classification` | Ambiguous schemas, strict JSON fidelity critical | Standard extraction/classification at volume | High-volume labels, routing pre-screen | Often Tier 3-viable; validate output format before downgrading |
| **Summarisation** | `summarization` | Long-document, high-stakes executive summaries | Routine meeting/doc summaries | Short-snippet digests, internal drafts | Length of source matters more than tier label — check context window in `PRICING_SOURCES.md` |
| **Code Generation** | `coding_agent` | Complex/multi-file correctness-critical code | Routine functions, boilerplate, refactors | Trivial snippets, test-data generation | Verify with tests; never auto-downgrade correctness-critical paths on `must stay frontier` |
| **RAG / Q&A** | `rag_knowledge` | Synthesis-heavy answers over retrieved context | Standard grounded Q&A with citations | Retrieval triage, query rewriting, easy lookups | Tier 2 default; Tier 1 only when synthesis (not retrieval) is the bottleneck |
| **Agentic / Multi-step** | `coding_agent` | Planning, tool-use, error-recovery steps | Single-step tool calls, routine sub-tasks | Step classification, trivial sub-tasks | Hardest to downgrade safely; route easy sub-steps cheap, keep planning frontier |

**Reading the matrix:** "Tier 2 default target" means the engine's downgrade candidate and top-3 comparison anchor — not a guarantee of sufficiency. The user always sees current vs recommended per line and the 1-sentence reason, and confirms before saving.

## 3. Citations & Sources

No score is asserted in this draft. Each tier placement must be backed before submission by a public leaderboard or official provider documentation, recorded as `[VERIFY_BENCHMARK_URL]` + `[SCORE_TBD]` + checked date.

| Placement claim to back | Source to cite (public) | Citation placeholder |
|---|---|---|
| Tier 1 vs Tier 2 vs Tier 3 ordering for Chat / general quality, per provider | LMSYS Chatbot Arena leaderboard | [VERIFY_BENCHMARK_URL] — score [SCORE_TBD] — checked [CHECKED_YYYY-MM-DD] |
| Price-vs-quality positioning (is the "mid" really balanced? is "small" really cheapest-viable?) | Artificial Analysis model intelligence / price listings | [VERIFY_BENCHMARK_URL] — score [SCORE_TBD] — checked [CHECKED_YYYY-MM-DD] |
| Code Generation + Agentic tier placement | SWE-bench (public leaderboard/dataset) | [VERIFY_BENCHMARK_URL] — score [SCORE_TBD] — checked [CHECKED_YYYY-MM-DD] |
| General reasoning / multi-task placement (cross-check vs Arena) | LiveBench | [VERIFY_BENCHMARK_URL] — score [SCORE_TBD] — checked [CHECKED_YYYY-MM-DD] |
| Context window, capability limits, caching/batch availability per model ID | Official provider documentation for each `[VERIFY_MODEL_ID]` in `PRICING_SOURCES.md` | [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD] |
| Hosted Llama (Groq/Together) tier mapping | Host catalog + official model card for the exact hosted ID | [VERIFY_BENCHMARK_URL] — score [SCORE_TBD] — checked [CHECKED_YYYY-MM-DD] |

**Completion rule:** a placement is "verified" only when its row has a real URL, a real score/metric copied from that source, and a real checked date. Until then the placement is a stated judgment (§4), not a cited fact.

## 4. Routing Split & Judgment Notes

### 4.1 Assumed easy-vs-hard routing split (cost engine)

- **Default assumption:** when routing is enabled and eligible, **30% of monthly requests are "easy" and routed to the cheap leg** (`cheapModelId`, typically one tier down / Tier 3 or Tier 2 target), and **70% are "hard" and stay on the primary target model** (`WorkloadLineInput.routing.cheapPercent = 30`, `EngineInput.assumptions.defaultRoutingCheapPercent = 30` per `docs/TRD.md`). Segments always sum to 100%; no request is priced twice.
- **User override:** `routing.cheapPercent` (0–100) and `routing.cheapModelId` override the default per workload line. Routing is only applied when `routing.enabled` is true and eligibility guards pass; otherwise 100% stays on the primary target and the lever records "not applied" with a reason.
- **Eligibility guards:** suppressed when `qualityTier` is `must stay frontier` (unless explicit user override), when `latencyTolerance` is `low` and the cheap leg is higher-latency, or when the cheap model has no valid `PricingEntry` (warn + disable routing for that line, continue pricing).
- **Order reminder:** routing split happens **after** downgrade selection and **before** caching/batch pricing on each segment, with the Meterline 20% discount applied once, last, on the optimized subtotal (`docs/TRD.md` §2.2).

### 4.2 Where judgment was used (explicit)

| # | Judgment call | Rationale / risk | Revisit trigger |
|---|---|---|---|
| J1 | Tier labels follow **provider lineup position** (flagship/mid/small in `PRICING_SOURCES.md`), not a cross-provider benchmark rank. | Keeps engine deterministic and auditable; cross-provider ranking without verified scores would be fabricated precision. | Re-tier from Arena/Artificial Analysis/LiveBench scores once `[SCORE_TBD]` is filled. |
| J2 | Claude Sonnet-class placed in **Tier 2 (mid)** and Gemini Flash class in **Tier 2 (mid)** by lineup position. | Both are positioned as the balanced class in `PRICING_SOURCES.md`; near-frontier results on some public boards would still not promote them to Tier 1 without a cited score. | Promote only with `[VERIFY_BENCHMARK_URL]` evidence showing Tier-1-band scores. |
| J3 | Mistral mid recorded as **"Medium class"** and small as **"Small/Nemo-small class"** (PRD wording was "Medium or Small / Nemo-small"). | PRD left the exact SKU open; this doc preserves both names until `[VERIFY_MODEL_ID]` resolves the exact hosted ID. | Pin one exact model ID per tier + URL/date in `PRICING_SOURCES.md`. |
| J4 | DeepSeek and OpenAI **small** labels kept generic ("small/distill class", "Nano/mini class"). | `PRICING_SOURCES.md` intentionally uses class labels pending ID verification; inventing a precise SKU would be fabrication. | Replace with exact IDs once verified against official pricing/docs. |
| J5 | Hosted Llama tier = **size class via Groq/Together**, host to be verified per tier. | Same weight class can price/latency-differ by host; tier must follow the verified host+ID pair, not the weight name alone. | Lock `[VERIFY host]` per line; re-tier if the host only offers a subset. |
| J6 | **Code Generation and Agentic/Multi-step share** engine `taskType: "coding_agent"` in MVP (`docs/BACKEND_SCHEMA.md`). | Current schema has one code/agent bucket; splitting the enum now would churn API/DB before either needs distinct pricing. The matrix above differentiates them by recommendation + routing guidance instead. | Split into `code_generation` / `agentic_multi_step` only if engine pricing or UI gating diverges. |
| J7 | Default routing split set to **30% easy / 70% hard**. | Matches TRD `defaultRoutingCheapPercent: 30`; a conservative easy share (hard stays majority) avoids overstating savings on cold-arrival estimates. | Tune only with user-overridable defaults + documented rationale; never silently assume >50% easy. |
| J8 | RAG/Q&A Tier 1 reserved for **synthesis** bottleneck, not retrieval. | Retrieval quality is largely a system property (index/reranker), so defaulting RAG to frontier would overstate the model lever. | Adjust if cited RAG benchmarks show a material Tier 1 vs Tier 2 gap for the exact IDs. |

## 5. Completion Checklist (before submission)

- [ ] Every `[VERIFY_BENCHMARK_URL]` replaced with a real public leaderboard/provider-docs URL; every `[SCORE_TBD]` replaced with the score/metric copied from that source.
- [ ] Every `[VERIFY_MODEL_ID]` (and hosted `[VERIFY host]`) resolved to the exact ID in `PRICING_SOURCES.md`.
- [ ] Tier placements re-checked against cited scores; any re-tier recorded in §4.2 with rationale.
- [ ] Default routing split (30% easy / 70% hard) confirmed against `docs/TRD.md` engine assumptions.
- [ ] No `[SCORE_TBD]`, `[VERIFY_BENCHMARK_URL]`, or `[VERIFY_MODEL_ID]` placeholder remains.
