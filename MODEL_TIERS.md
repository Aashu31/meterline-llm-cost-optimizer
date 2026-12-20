# Model Tiers — Meterline LLM Cost Optimizer

> **Location:** Repository root (`/MODEL_TIERS.md`)  
> **Status:** Synced 1-to-1 with `src/data/tiers.ts` and `src/data/models.ts` (no invented benchmark scores)  
> **Last synced:** 2026-12-21  
> **Companions:** `PRICING_SOURCES.md`, `src/data/tiers.ts`, `src/data/models.ts`

## 1. Tier Definitions & Quality Gating

| User-Facing Tier | Engine `ModelTier` | Quality Requirement (`QualityRequirement`) | Engine Behavior (`src/lib/cost-engine/engine.ts`) |
|---|---|---|---|
| **Tier 1 (Frontier)** | `flagship` | `must_stay_frontier` | Downgrade selects only from `["flagship"]`; auto-routing to `small` is **suppressed**. |
| **Tier 2 (Mid-Tier)** | `mid-tier` | `good_enough` | Downgrade selects cheapest `["mid-tier"]` model; 30% easy-request routing to `small` enabled when a cheaper `small` model exists. |
| **Tier 3 (Small / Fast)** | `small` | `cheapest_that_works` | Downgrade selects cheapest `["small"]` model; no further routing split applied. |

**Model lineup (matches `src/data/models.ts` 1-to-1):**

| Provider (`ProviderId`) | `flagship` | `mid-tier` | `small` |
|---|---|---|---|
| OpenAI (`openai`) | `openai-gpt-4o` | `openai-gpt-4o-mini` | `openai-gpt-4-1-nano` |
| Anthropic (`anthropic`) | `anthropic-claude-opus-5-5` | `anthropic-claude-sonnet-5-5` | `anthropic-claude-haiku-5-5` |
| Google Gemini (`google`) | `google-gemini-3-1-pro` | `google-gemini-3-8-flash` | `google-gemini-3-1-flash-lite` |
| Mistral (`mistral`) | `mistral-large-4` | `mistral-small-4` | `mistral-ministral-3-3b` |
| DeepSeek (`deepseek`) | `deepseek-v4-pro` | `deepseek-flash` | `deepseek-flash-offpeak` |
| Hosted Open-Weight (`hosted_open_weight`) | `together-llama-3-1-405b` | `groq-llama-3-3-70b-versatile` | `groq-llama-3-1-8b-instant` |

## 2. Task-Type × Quality Tier Matrix (`MODEL_TASK_TIERS` in `src/data/tiers.ts`)

All 6 `TaskType` values map deterministically to `tiersByQuality` (`must_stay_frontier → ["flagship"]`, `good_enough → ["mid-tier"]`, `cheapest_that_works → ["small"]`) with task-specific tradeoff guidance shown in the Top-3 comparison table:

| `TaskType` | `flagship` (when needed) | `mid-tier` (default balanced) | `small` (cheapest viable) | Task Note |
|---|---|---|---|---|
| `chat` | Nuanced/multi-turn, brand-critical, long-context reasoning. | General support and assistant chat (default target). | Short FAQs, greetings, and easy intents. | Start Tier 2; escalate only the hard slice via routing. |
| `classification_extraction` | Ambiguous schemas where strict JSON fidelity is critical. | Standard extraction and classification at volume. | High-volume labels and routing pre-screen. | Often Tier 3-viable; validate output format before downgrading. |
| `summarisation` | Long-document, high-stakes executive summaries. | Routine meeting and document summaries. | Short-snippet digests and internal drafts. | Source length matters more than tier label; check context window. |
| `code_generation` | Complex, multi-file correctness-critical code. | Routine functions, boilerplate, and refactors. | Trivial snippets and test-data generation. | Verify with tests; never auto-downgrade correctness-critical paths on `must_stay_frontier`. |
| `rag_qa` | Synthesis-heavy answers over retrieved context. | Standard grounded Q&A with citations. | Retrieval triage, query rewriting, and easy lookups. | Tier 2 default; Tier 1 only when synthesis (not retrieval) is the bottleneck. |
| `agentic_multi_step` | Planning, tool use, and error-recovery steps. | Single-step tool calls and routine sub-tasks. | Step classification and trivial sub-tasks. | Hardest to downgrade safely; route easy sub-steps cheap and keep planning frontier. |

## 3. Routing Split Assumptions (`ROUTING_SPLIT_ASSUMPTIONS` in `src/data/tiers.ts`)

Conservative uniform default: **`easyShare: 0.3` (30% easy / 70% hard)** across all 6 task types — keeping the majority on the primary target avoids overstating savings on cold-arrival estimates:

| `TaskType` | `easyShare` | Rationale |
|---|---:|---|
| `chat` | `0.30` | Conservative default (30% easy FAQs/greetings, 70% harder multi-turn chat). |
| `classification_extraction` | `0.30` | Conservative default (30% clear-cut labels routed cheap, 70% primary target). |
| `summarisation` | `0.30` | Conservative default (30% short digests routed cheap, 70% longer docs primary). |
| `code_generation` | `0.30` | Conservative default (30% boilerplate/snippets cheap, 70% complex code primary). |
| `rag_qa` | `0.30` | Conservative default (30% simple lookups/re-writes cheap, 70% synthesis primary). |
| `agentic_multi_step` | `0.30` | Conservative default (30% trivial sub-steps cheap, 70% planning/tool use primary). |

## 4. Benchmark Sources & Where Judgment Was Used

No fabricated benchmark scores are stored in this repo. Official references to cross-check before claiming quantitative tier rankings:
- Public general quality: LMSYS Chatbot Arena (`https://lmarena.ai`), LiveBench (`https://livebench.ai`)
- Price-vs-intelligence positioning: Artificial Analysis (`https://artificialanalysis.ai`)
- Coding / agentic benchmarks: SWE-bench (`https://www.swebench.com`)
- Provider documentation & pricing URLs: listed per provider in `PRICING_SOURCES.md`

**Explicit judgment calls:**
1. **Provider lineup position over synthetic cross-provider scores:** Models are grouped by provider tier (`flagship` / `mid-tier` / `small`) rather than inventing an unverified unified benchmark score.
2. **DeepSeek `small` slot (`deepseek-flash-offpeak`):** DeepSeek offers V4 Pro and V4.1 Flash with 50% off-peak rates rather than a separate small/distill SKU; using off-peak pricing fills the Tier 3 cost slot transparently with a clear `notes` caveat.
3. **Mistral `small` slot (`mistral-ministral-3-3b`):** Replaces retired Nemo direct-API SKU; `supportsCaching` explicitly marked `false`.
4. **Uniform conservative `0.30` routing split:** Keeps estimates honest and reproducible without assuming `>50%` easy traffic on unknown production prompts.
5. **Suppressing routing on `must_stay_frontier`:** Prevents silently routing 30% of traffic to a `small` model when a user explicitly asks to stay frontier.
