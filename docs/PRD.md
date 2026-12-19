# PRD — Meterline LLM Cost Optimizer

> **Status:** Draft (implementation-ready)  
> **Owner:** Product + Engineering (Meterline take-home)  
> **Last updated:** 2026-12-20  
> **Source of truth inputs:** `docs/BRIEF.md` (missing at authoring time), `docs/PROJECT_STATE.md` (missing at authoring time). This PRD is derived from the assignment brief provided in-session. Where live data is required (pricing URLs, verified rates, dates), values are marked **`[VERIFY]`** — no prices or benchmarks are invented.

## 1. Product Overview & Positioning

### 1.1 App name
- **Working name:** `Meterline LLM Cost Optimizer` (placeholder; finalize in `PROJECT_STATE.md` / branding pass).
- **Public-facing promise (one line):** “See exactly how much you could save on LLM spend — in 60 seconds, no signup.”

### 1.2 Target persona
| Persona | Context | Pain | What they need from this tool |
|---|---|---|---|
| **Primary:** Technical founder / eng lead at an AI-native startup | Shipping features on frontier APIs; 10k–5M req/mo; limited FinOps bandwidth | Knows the bill is high, doesn’t know which levers matter or how much each saves | A fast, credible, numbers-first estimate they can act on or share with their team |
| **Secondary:** Platform/infra engineer owning LLM spend | Evaluating model mix, caching, batching | Needs defensible math, not marketing | Transparent assumptions, per-lever breakdown, no double-counting |
| **Tertiary (lead):** Finance/ops stakeholder | Approves vendor/commit decisions | Wants a bottom-line number and a next step | Headline savings + a clear CTA to Meterline for committed discounts |

### 1.3 Core problem
Teams overpay for LLM inference because they:
- Default to **frontier/flagship models** for workloads that mid-tier or small models can handle.
- Miss **prompt caching** savings on repeated system/context prefixes.
- Miss **batch pricing** on non-latency-sensitive workloads.
- Miss **model routing** (send only the hard % to a flagship, rest to a cheaper tier).
- Lack visibility into **committed-use/volume discounts** (Meterline’s 20% lever).

The result: 30–70% avoidable spend (order-of-magnitude; **not a guaranteed claim** — the tool shows the user’s own math).

### 1.4 Meterline’s lead-gen objective
- Deliver immediate, trustworthy value with **zero login** (cold-arrival friendly).
- Convert high-intent users into leads **after** value is shown (post-results email capture).
- Route qualified leads (>$1,000/mo modeled savings) to a **Meterline CTA** (committed discount / consultation). **[VERIFY]** exact CTA URL/calendly/contact.
- Preserve trust with an **honest “already efficient”** state for low-savings (<$50/mo) users — no dark patterns, no forced capture.

## 2. Core User Journey (No-Login Cold Arrival → Share)

### 2.1 Journey map
1. **Cold landing** (tweet / HN / newsletter link)
   - Lands on `/` with a single clear headline, subhead, and an above-the-fold “Add your workload” input. No auth wall, no modal.
   - Trust cues: “Deterministic math. No login. Your data stays in your browser until you save.”
2. **Multi-line workload input (manual + AI intake)**
   - User adds one or more workload lines (provider, model, req/mo, avg input tokens, avg output tokens, % repeatable prefix, latency tolerance, batch-eligible %).
   - **Manual path:** structured form rows with sensible defaults.
   - **AI intake path:** user pastes a plain-English description (e.g., “We run ~200k GPT-4o calls/month, 2k input / 500 output, mostly support chat, half the prompt is the same system message”). Server parses into structured rows; user reviews/edits inferred fields before calculating.
   - Draft persists to `localStorage` (key namespaced, e.g. `meterline:workload:v1`).
3. **Instant deterministic results breakdown**
   - On “Calculate savings”, the cost engine runs deterministically (client-side for instant UX; same logic shared/isomorphic with server for persistence/sharing). No LLM in the math.
   - Results render immediately: headline KPIs, per-line breakdown, top-3 model comparison, lever contribution chart.
4. **Post-results email capture + Meterline CTA**
   - Email capture appears **after** results (never blocks seeing value).
   - If modeled savings **> $1,000/mo**: show primary Meterline CTA (“Lock in an extra 20% with Meterline committed pricing” / “Talk to Meterline”) alongside capture. **[VERIFY]** CTA destination.
   - If modeled savings **< $50/mo**: show honest “You’re already running lean” state with optional tips and optional (non-pushy) email capture for price-drop updates (post-MVP) — no sales CTA.
   - Mid band ($50–$1,000/mo): show savings summary + soft capture (“Email me this report”).
5. **Public shareable URL with stripped PII and dynamic OG preview**
   - “Share report” generates a public URL `/r/[slug]` containing only non-PII workload + results snapshot.
   - Link unfurls with dynamic OG/Twitter card showing headline savings (no email, no company name).

### 2.2 Primary success metrics (instrumentation placeholders)
- `landing_view` → `workload_started` → `calculate_clicked` → `results_viewed` → `email_captured` → `share_created` → `cta_clicked`.
- North-star: **qualified lead rate** = captures where modeled savings > $1,000/mo / unique calculators.

## 3. MVP Feature Requirements (All 6)

### FR-1: Workload Input (Manual + Persistent)
**Goal:** Let a user model their real LLM spend across providers/models in under 2 minutes.

**Requirements:**
- Support **≥ 6 providers** with **flagship / mid-tier / small** tiers each (minimum one model per tier):
  - OpenAI (e.g., flagship: GPT-4o class; mid: GPT-4o-mini class; small: nano/mini class) **[VERIFY model IDs/rates]**
  - Anthropic (Claude flagship / Sonnet-class mid / Haiku-class small) **[VERIFY]**
  - Google Gemini (Pro/flagship / Flash mid / Flash-lite small) **[VERIFY]**
  - Mistral (Large / Medium or Small / Nemo-small) **[VERIFY]**
  - DeepSeek (flagship / mid / small/distill as listed) **[VERIFY]**
  - Hosted open-weight (e.g., Llama 3.x on Groq/Together) — flagship/mid/small tiers **[VERIFY provider+model]**
- Per workload line fields (all user-editable):
  - `provider` (enum), `model` (enum, filtered by provider), `tier` (flagship|mid|small, derived but overridable)
  - `monthlyRequests` (integer ≥ 0)
  - `avgInputTokens` (integer ≥ 0), `avgOutputTokens` (integer ≥ 0)
  - `cachedInputPercent` (0–100, % of input that is repeatable prefix / cache-eligible)
  - `latencyTolerance` (enum: `low` | `medium` | `high`) — informs routing/batch eligibility
  - `batchEligiblePercent` (0–100, % of requests that can be batched)
- Multi-line: add/remove/duplicate lines; minimum 1 line; soft cap 20 lines (perf/UX).
- **`localStorage` persistence:** auto-save draft on change (debounced); restore on load; “Clear draft” control. Schema-versioned key to allow migrations.
- Inline validation with human-readable errors; calculate disabled until valid.
- Pricing data source is a **versioned, checked-in config** (`pricing.ts`/`pricing.json`) with `lastVerifiedAt` and source URL per model. **[VERIFY]** all rates before launch.

**Acceptance:**
- User can model ≥ 2 lines across different providers, refresh, and see draft restored.
- Invalid values (negative, >100%) are blocked with inline messages.

### FR-2: Plain-English AI Intake (Structured, Safe)
**Goal:** Reduce time-to-first-result for cold users who won’t fill a form.

**Requirements:**
- A prominent “Describe your workload” textarea accepts plain English (and numbers).
- On submit, client calls **`POST /api/intake`** (server-side). Server calls LLM, validates response against strict Zod schema, returns structured workload lines.
- **Structured JSON validation:** server rejects non-conforming LLM output; only schema-valid data reaches the client.
- **Inferred-field markers:** every field the AI inferred (not explicitly stated by user) is flagged `inferred: true` in the response; UI renders a visible “inferred” badge per field/row so users can verify.
- **Edit-before-calculate review:** AI results populate the editable form in a “Review & confirm” state; user must explicitly click “Calculate savings” (no auto-calc on AI response).
- **Manual fallback:** if AI fails, times out, returns invalid JSON, or the daily cap is hit, UI shows a non-blocking error and keeps/opens the manual form with any partially parsed safe defaults. The tool remains fully usable without AI.
- No PII required; intake text is not stored beyond request processing unless user opts into saving (and then PII stripping rules apply).

**Acceptance:**
- Given a sample prompt, API returns schema-valid lines with inferred flags; UI shows badges.
- Simulated AI failure falls back to manual form with no dead end.

### FR-3: Deterministic Cost Engine
**Goal:** Produce trustworthy, reproducible savings math with no LLM involvement.

**Requirements:**
- Pure, deterministic function(s): same input => same output. No randomness, no LLM calls.
- Levers (applied in a defined order; see TRD §2 for the contract):
  1. **Model downgrade** (flagship → mid/small where latency/quality tolerance allows)
  2. **Routing split** (route `X%` to cheap model, `100-X%` to target based on complexity/latency)
  3. **Prompt caching** (discount cached-input portion on the post-routing model’s cached-input price)
  4. **Batch pricing** (discount batch-eligible portion on batch price where supported)
  5. **Meterline 20% committed discount** (applied last, on the post-optimization subtotal)
- **Explicit non-double-counting rules:**
  - Each request token is priced exactly once per cost component (input/output/cached-input).
  - Routing splits volume before per-model pricing; percentages are of the line’s monthly requests and must sum to 100%.
  - Caching applies only to the `cachedInputPercent` portion of input tokens on the model that receives them.
  - Batch applies only to `batchEligiblePercent` of requests and uses batch rates; non-batch uses standard rates. A request cannot be both batch and non-batch.
  - Meterline 20% applies to the final optimized subtotal (after 1–4), not to the baseline, and not re-applied per lever.
  - Engine returns a per-lever savings breakdown that sums to `baseline - optimized` (within rounding tolerance of $0.01).
- Baseline = current model at standard rates, no levers. Optimized = after all applicable levers.

**Acceptance:**
- Unit tests prove determinism and non-double-counting (sum of lever deltas == total delta).
- Edge cases handled (see TRD §2.3).

### FR-4: Results Page (Decision-Ready)
**Goal:** Make the savings obvious and credible.

**Requirements:**
- **Headline KPIs:** current monthly cost, optimized monthly cost, monthly savings ($ and %), annualized savings.
- **Per-line breakdown table:** baseline vs optimized per workload line, levers applied, assumptions/inferred markers carried through.
- **Top-3 model comparison:** for the primary/selected line, show current model vs up to 2 cheaper viable alternatives with estimated monthly cost and tradeoff note (quality/latency/capability) — factual, labeled as estimates. **[VERIFY]** capability notes.
- **Lever contribution chart:** visual (bar/waterfall) showing contribution of downgrade, routing, caching, batch, Meterline 20% to total savings. Must reconcile to totals.
- “How we calculated this” expandable: shows assumptions, pricing version/date, and non-double-counting note.
- States: loading (skeleton), empty (no lines), error, “already efficient”.

**Acceptance:**
- Chart totals equal headline savings; per-line rows sum to headline totals.

### FR-5: Lead Capture, Persistence, Transactional Email, Abuse Protection
**Goal:** Convert value into qualified Meterline leads safely.

**Requirements:**
- **Post-results email capture:** email field + consent/context copy (“Send me this report”). Optional company/role fields **only** behind an explicit expand — not required.
- **Persistent DB storage:** store lead + report snapshot (inputs + outputs + pricing version + timestamp + slug) in Postgres (Neon/Supabase). PII (email) stored only in lead table; report snapshot linked by ID but public share view excludes PII.
- **Transactional email:** on capture, send report summary + share link via Resend. Email failure must not block save/share (log + graceful UI).
- **Abuse protection:**
  - Per-IP rate limit on lead capture (e.g., 5/hour/IP, configurable) and on `/api/intake` (see FR-6/TRD).
  - Honeypot field + basic bot timing check.
  - Input size caps; disposable-email blocking is optional (post-MVP) — **[VERIFY]** product preference.
  - No secrets in client; all writes via serverless functions.

**Acceptance:**
- Valid submission persists row and triggers email (or logs a retriable failure) once; rate-limited repeat is rejected with 429 and friendly message.

### FR-6: Shareable Public Result URL + Dynamic OG
**Goal:** Make results easy to forward and clickable on social.

**Requirements:**
- Generate unique slug (`/r/[slug]`, unguessable, e.g., nanoid/ulid). Public page renders the saved snapshot (no recalculation drift).
- **PII stripped:** public payload contains no email, no IP, no free-text intake that may contain secrets/PII; only structured workload + computed results + metadata.
- **Dynamic OG/Twitter card:** `/r/[slug]` serves meta tags (and OG image route if implemented) showing app name, headline monthly savings, and “LLM cost estimate” context. **[VERIFY]** OG image approach (static template vs `@vercel/og`).
- Share actions: copy link, X/Twitter share link, LinkedIn share link.
- Public page is indexable only if intended (**[VERIFY]**; default `noindex` for user reports to avoid PII/garbage indexing).

**Acceptance:**
- Opening `/r/[slug]` in an incognito window shows the same numbers; view-source/meta shows no PII.

## 4. Explicit Non-Goals (Out of Scope for MVP)

| Item | Status | Notes |
|---|---|---|
| Live spot-check (real API call to verify pricing/latency) | **Out of scope (MVP)** | Bonus/Post-MVP. Would require keys, consent, and safety controls. |
| CSV import of usage logs | **Out of scope (MVP)** | Bonus/Post-MVP. Manual + AI intake covers cold-start. |
| Price-change email alerts | **Out of scope (MVP)** | Bonus/Post-MVP. Needs scheduler + subscription prefs. |
| Embeddable widget | **Out of scope (MVP)** | Bonus/Post-MVP. Requires iframe/script packaging and theming. |
| Authenticated user accounts / dashboards | Out of scope | Conflicts with no-login cold arrival. |
| Real-time provider billing integration | Out of scope | Requires OAuth/secure key handling. |
| Team collaboration / multi-user editing | Out of scope | — |

## 5. Acceptance Criteria & Quality Gates

### 5.1 Functional acceptance (release-blocking)
- [ ] All 6 MVP features (FR-1..FR-6) work end-to-end on the deployed URL.
- [ ] No-login flow: landing → input → results → capture → share works without auth.
- [ ] AI intake failure does not block manual calculation.
- [ ] Savings math is deterministic and reconciles (lever sum == total).
- [ ] Public share URL contains no PII.
- [ ] Rate limits and $5/day LLM cap enforced (see TRD §4).

### 5.2 Quality gates
- **Lighthouse (mobile, emulated, cold load on deployed URL):** Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90. SEO ≥ 90 target (non-blocking unless shareability affected). **[VERIFY]** record report links.
- **Automated tests:** ≥ 8 total, including **≥ 5 cost-engine tests** (must include a non-double-counting proof) and **≥ 2 LLM output validation tests**.
- **CI:** green on `main`/PR — lint, type-check, test (`.github/workflows/ci.yml`).
- **Git hygiene:** commits on **≥ 5 distinct calendar days** (verifiable in git history).
- **Security:** zero client-side secrets; server-only env vars; PII stripped from public artifacts.

### 5.3 Definition of done (per feature)
- Implemented behind/within the agreed contract (TRD).
- Tests added/updated and passing in CI.
- Docs updated (`PROJECT_STATE.md`, and relevant docs) with decisions and verified file paths.
- No regressions to deterministic math or PII rules.

## 6. Open Items / Verification Checklist

| Item | Owner | Status |
|---|---|---|
| Confirm app name | Product | Placeholder |
| Verify model IDs & per-1M-token rates (input/output/cached/batch) per provider | Eng | **[VERIFY]** |
| Confirm Meterline CTA destination (URL/calendly/email) | Meterline | **[VERIFY]** |
| Confirm OG image strategy (`@vercel/og` vs static) | Eng | **[VERIFY]** |
| Confirm indexability of `/r/[slug]` | Product/SEO | **[VERIFY]** (default noindex) |
| Confirm analytics stack (if any) | Eng | **[VERIFY]** |

## 7. Appendix — Pricing Config Shape (reference)

See `docs/TRD.md` §2 for the authoritative TypeScript interfaces. Pricing entries must carry: `provider`, `model`, `tier`, `inputPer1M`, `outputPer1M`, `cachedInputPer1M | null`, `batchInputPer1M | null`, `batchOutputPer1M | null`, `sourceUrl`, `lastVerifiedAt`.
