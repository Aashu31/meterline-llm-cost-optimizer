# PROJECT_STATE — Meterline LLM Cost Optimizer

> Last updated: 2026-12-21  
> Owner: Document Manager Team

## Project
- **Name (placeholder):** Meterline LLM Cost Optimizer
- **GitHub repo (connected 2026-12-20):** https://github.com/Aashu31/meterline-llm-cost-optimizer (public; `main` tracking `origin/main`). `TEAM_MEMORY.md` is local-only (`.gitignore`) and was purged from pushed history.
- **Goal:** No-login LLM cost-savings calculator for cold traffic; deterministic math + AI intake + lead-gen CTA.
- **Source of truth:** `docs/BRIEF.md` (not present on disk at time of doc generation). Requirements captured from assignment brief in-session; verify against BRIEF when added.

## Document status

| Document | Status | Notes |
|---|---|---|
| `docs/BRIEF.md` | **Missing** | Not found on disk. Needs to be added/confirmed as the canonical brief. |
| `docs/PRD.md` | **Complete (draft, impl-ready)** | Covers positioning, journey, all 6 MVP FRs, non-goals, acceptance/quality gates. Unverified items marked `[VERIFY]`. |
| `docs/TRD.md` | **Complete (draft, impl-ready)** | Covers stack, engine TS contracts + lever order/non-double-counting rules, AI intake contract, security/rate limits/$5/day cap, testing/CI. |
| `docs/UI_UX_DESIGN.md` | **Complete (draft, impl-ready)** | Design direction/tokens, screen specs (landing/intake/review/results/conditional CTA/capture/share/OG), interaction/error states, a11y+Lighthouse targets. |
| `docs/FLOW_STRUCTURE.md` | **Complete (draft, impl-ready)** | Mermaid: end-to-end journey, AI intake+fallback, cost-engine lever pipeline, lead/DB/share/OG flow, sitemap/route map. |
| `docs/DATABASE_SCHEMA.md` | **Complete (draft, impl-ready)** | Mermaid ERD, Postgres DDL for `reports`/`workload_lines`/`leads`/`api_usage_logs`/`daily_llm_spend`, indexes, retention, PII-public projection rules. |
| `docs/BACKEND_SCHEMA.md` | **Complete (draft, impl-ready)** | Endpoint table, Zod request/response schemas, standard error contract, Resend email contract, security/validation notes. |
| `docs/AUTH_AND_AUDIT.md` | **Complete (draft, impl-ready)** | No-login model, slug entropy, PII stripping, IP hashing, rate limits, 4k-char cap, atomic $5/day cap, audit checklist, threat model. |
| `docs/GOVERNANCE.md` | **Complete (draft, enforceable)** | Conventional Commits, banned messages, 5+ distinct-day check, AI-vs-deterministic boundary, secrets/pricing/data-integrity rules, CI/Lighthouse gates. |
| `docs/IMPLEMENTATION_PLAN.md` | **Complete (draft, execution-ready)** | 6-day phased schedule mapped to `BUILD_LOG.md`, exit criteria per day, risk/buffer controls, definition of done. |
| `docs/TASK_BREAKDOWN.md` | **Complete (draft, execution-ready)** | Granular ML-001+ tickets by day (owner/files/deps/AC/verify) and submission gate checklist. |
| `/ARCHITECTURE.md` (repo root) | **Complete (draft, impl-ready)** | Root system architecture: Mermaid system diagram (Browser/localStorage → serverless API → LLM/Postgres/Resend/OG), end-to-end data flow, stack trade-offs, LLM cost/latency bounds, scaling to 10k reports/day. |
| `/PRICING_SOURCES.md` (repo root) | **Complete (placeholder template)** | Root pricing audit trail in exact per-provider pattern (model input/output, prompt caching write/read, batch pricing) for 6 providers; all prices/URLs/dates are `[VERIFY_PRICE]` / `[VERIFY_OFFICIAL_PRICING_URL]` / `[CHECKED_YYYY-MM-DD]` placeholders — no invented live prices. |
| `/MODEL_TIERS.md` (repo root) | **Complete (placeholder template)** | Root tier definitions (Tier 1 Frontier/Tier 2 Mid/Tier 3 Small mapped to quality requirements), 6-task-type quality matrix, citation placeholders (`[VERIFY_BENCHMARK_URL]`/`[SCORE_TBD]`, no invented scores), routing-split (30% easy/70% hard default) and judgment notes (J1–J8). Lineup matches `PRICING_SOURCES.md` exactly. |
| `/PRICING_SOURCES.md` (repo root) | **Complete (placeholder template)** | Root pricing audit trail in exact per-provider pattern (model input/output, prompt caching write/read, batch pricing) for 6 providers; all prices/URLs/dates are `[VERIFY_PRICE]` / `[VERIFY_OFFICIAL_PRICING_URL]` / `[CHECKED_YYYY-MM-DD]` placeholders — no invented live prices. |
| `/MODEL_TIERS.md` (repo root) | **Complete (placeholder template)** | Root tier definitions (Tier 1 Frontier/Tier 2 Mid/Tier 3 Small mapped to quality requirements), 6-task-type quality matrix, citation placeholders (`[VERIFY_BENCHMARK_URL]`/`[SCORE_TBD]`, no invented scores), routing-split (30% easy/70% hard default) and judgment notes (J1–J8). Lineup matches `PRICING_SOURCES.md` exactly. |
| `/PROMPTS.md` (repo root) | **Complete (draft; §5 iteration log pending Day 2/6 evidence)** | Root intake prompt contract: full system prompt with delimited untrusted input, LLM Zod output + canonical `inferredFields` map (UI boolean expansion), temperature-0/no-math rationale, exact fallback rules (timeout/invalid JSON/$5 cap → manual), and placeholder iteration template (no fabricated results). |
| `/TESTS.md` (repo root) | **Complete (draft; suite planned, not yet implemented)** | Root test contract: exact run/lint/typecheck/CI commands, inventory of 10 required tests (E1–E8 engine incl. baseline, downgrade gating, caching, batch, non-double-counting proof, edges, determinism, routing; L1–L2 LLM validation) + 2 recommended, and manual checklists for $5/day cap, `/r/[slug]` PII stripping, and Lighthouse mobile gates. No `src/` exists yet. |
| `/BUILD_LOG.md` (repo root) | **Template (no day completed yet)** | 6-day log template (Day 1–Day 6) with exact fields (Hours worked, Shipped today, Learned, Stuck on, Tomorrow) as `[FILL_IN_AFTER_DAY_N]` placeholders; rules state no padding/backdating, must match `git log` (6 dated entries, 5+ distinct commit days). |
| `/DEVLOG.md` (repo root) | **Template created — no work logged yet** | Engineering scratchpad for Windows 11/PowerShell/VS Code/OpenCode/GitHub (`Aashu31`): environment + PowerShell commands, `.env` checklist (names only), DB/Resend/Vercel verification notes, ML-* ticket tracking table (branch/SHA/status/blocker), debugging incident template (Symptom/Cause/Reproduction/Fix/Regression Test), and release/submission checks (CI green, Lighthouse mobile ≥85/90/90, exact root filenames, 5+ commit days, Google Form). |
| `/LANDING_COPY.md` (repo root) | **Complete** | Root launch copy: hero headline (7/10 words) + subheadline (14/25) reused verbatim from `docs/UI_UX_DESIGN.md`, primary CTA with "No login required" microcopy, social-proof block explicitly labeled `(MOCKED — placeholder for launch)`, and 5-question FAQ (data storage, accuracy, quality risk, Meterline revenue model, why no login). |
| `/PROMPTS.md` (repo root) | **Complete (draft; §5 iteration log pending Day 2/6 evidence)** | Root intake prompt contract: full system prompt with delimited untrusted input, LLM Zod output + canonical `inferredFields` map (UI boolean expansion), temperature-0/no-math rationale, exact fallback rules (timeout/invalid JSON/$5 cap → manual), and placeholder iteration template (no fabricated results). |
| `/TESTS.md` (repo root) | **Complete (draft; suite planned, not yet implemented)** | Root test contract: exact run/lint/typecheck/CI commands, inventory of 10 required tests (E1–E8 engine incl. baseline, downgrade gating, caching, batch, non-double-counting proof, edges, determinism, routing; L1–L2 LLM validation) + 2 recommended, and manual checklists for $5/day cap, `/r/[slug]` PII stripping, and Lighthouse mobile gates. No `src/` exists yet. |
| `/README.md` (repo root) | **Complete (draft; placeholders for URL/video/screenshots)** | Root project README: title/pitch, live demo + 3 screenshot placeholders (`[DEPLOYED_URL]`, `[DEMO_VIDEO_URL]`), 6 MVP features, quick start + Vercel deployment + env-var table (names only), 5 trade-off decisions, and full documentation map. **All 6 Step 2 root engineering files now complete.** |
| `/GTM.md` (repo root) | **Complete (553 words)** | Root go-to-market plan within the 300–700-word limit: exact ICP, trigger moment + verbatim search queries, named communities, week-by-week first-100 (25+35+25+15) zero-paid plan incl. Show HN/Product Hunt/teardowns, Meterline-only gateway-benchmark channel, and Week-1 numeric targets. |
| `/UNIT_ECONOMICS.md` (repo root) | **Complete (617 words; all commercial figures [ASSUMED])** | Root unit-economics model within 300–700 words: LTV (GP $20,160 on $10k/mo managed × 12% take × 70% GM × 24 mo), time-based CAC by GTM channel, funnel break-even (Report→Call 12% × Call→Paying 25% = 3.0%; 1 paying/mo covers $600 tool costs), $1M ARR path (70 customers ≈ 3,200 reports / 388 calls), and close-rate sensitivity. |
| `/LANDING_COPY.md` (repo root) | **Complete** | Root launch copy: hero headline (7/10 words) + subheadline (14/25) reused verbatim from `docs/UI_UX_DESIGN.md`, primary CTA with "No login required" microcopy, social-proof block explicitly labeled `(MOCKED — placeholder for launch)`, and 5-question FAQ (data storage, accuracy, quality risk, Meterline revenue model, why no login). |
| `/METRICS.md` (repo root) | **Complete (433 words; targets [ASSUMED])** | Root metrics plan within 200–500 words (explicitly no DAU): North Star = Monthly Qualified High-Savings Reports (>$1,000/mo + email/call, target 12 in Month 1); 3 input metrics with formulas/targets (Intake Completion ≥50%, AI-to-Results ≥70% + Fallback Recovery ≥40%, Share→New-Report ≥10%); Day-1 zero-PII event schema; Week-8 pivot threshold (North Star <5/mo + Report→Call <4% → gateway channel). |
| `/CUSTOMER_CONVERSATIONS.md` (repo root) | **Template created — pending real interviews** | Empty structured template: integrity note (no fabricated interviews; 150–300 words each; real 10–15 min conversations with LLM-API payers) + 3 identical interview sections with `[FILL_IN]` placeholders only (interviewee, role/stage, monthly spend, date/format, 3+ direct quotes, most surprising thing, what it changed in the product). |
| `/BUILD_LOG.md` (repo root) | **In progress — Days 1–4 logged, Days 5–6 pending** | Day 1–4 honest 0-hour entries (final ETE exams; no shipped work claimed). Day 5 = 2026-12-20 and Day 6 = 2026-12-21 with `[ACTUAL_HOURS]`/`[COMMITS_AND_FEATURES_TODAY]` placeholders to fill from real work. No padding/backdating; must match `git log`. |
| `/DEVLOG.md` (repo root) | **Template created — no work logged yet** | Engineering scratchpad for Windows 11/PowerShell/VS Code/OpenCode/GitHub (`Aashu31`): environment + PowerShell commands, `.env` checklist (names only), DB/Resend/Vercel verification notes, ML-* ticket tracking table (branch/SHA/status/blocker), debugging incident template (Symptom/Cause/Reproduction/Fix/Regression Test), and release/submission checks (CI green, Lighthouse mobile ≥85/90/90, exact root filenames, 5+ commit days, Google Form). |
| `/RETRO.md` (repo root) | **Template created — pending real build** | Retrospective template with the 5 exact prompts: hardest bug & root cause, reversed decision, intake prompt evolution, AI coding tool usage, and self-ratings (discipline/code quality/design sense/problem-solving/product thinking) with 150–400 words per answer and explicit no-fabrication rule. |

## Key locked decisions (from PRD/TRD/UI/FLOW/DB/API/AUTH/GOVERNANCE)
- **No-login cold arrival**; value before capture. No accounts/passwords/sessions for MVP.
- **Deterministic cost engine** (no LLM in math). Lever order: downgrade → routing split → prompt caching → batch pricing → Meterline 20% committed discount (final, on optimized subtotal only). Lever deltas must sum to total savings (±$0.01).
- **6+ providers**, flagship/mid/small tiers; pricing in versioned checked-in config with `sourceUrl` + `lastVerifiedAt` (`[VERIFY]` rates).
- **AI intake** via `POST /api/intake`, server-side only, 10s timeout, 4,000-char max, strict Zod validation, `inferredFields` markers, edit-before-calculate, manual fallback on failure/timeout/invalid JSON/cap.
- **Safety:** per-IP rate limits (`/api/intake` 10/hr, `/api/leads` 5/hr, `/api/reports` 20/hr, public reads 60/hr default); hard $5/day LLM spend cap (UTC daily counter, atomic pre-call reserve + post-call reconcile) returning `429` `AI_DAILY_CAP_REACHED` with manual fallback; zero client-side secrets.
- **Data model:** Postgres tables `reports`, `workload_lines`, `leads` (PII private), `api_usage_logs` (salted SHA-256 `ip_hash` only), `daily_llm_spend` (UTC date PK, cap default 5.00). Public reads use allowlisted projection only; never join `leads`.
- **Share:** unguessable slug (16–24 char crypto-random) at `/r/[slug]`; PII stripped (no email/IP/raw intake; labels dropped by default). Dynamic OG via `/api/og/[slug]` (or Next OG route) 1200×630, no PII. Default `noindex,nofollow`.
- **API contract:** `POST /api/intake`, `POST /api/reports` (deterministic calc + persist + canonical share creation), `GET /api/reports/[slug]`, `POST /api/leads` (persist lead then Resend; email failure does not block save), `GET /api/og/[slug]`, `GET /api/health`. Standard error shape `{ok:false,error:{code,message,retryAfterSec?,details?}}`.
- **Git/CI gates:** Conventional Commits; banned vague messages (`wip`, `update`); `git log --pretty=format:"%ad" --date=short | sort -u | wc -l` ≥ 5; CI runs lint/typecheck/test/build; Lighthouse mobile Perf ≥ 85 / A11y ≥ 90 / BP ≥ 90; ≥ 8 tests (≥ 5 engine incl. non-double-counting, ≥ 2 LLM validation).

## Open verification items
- [ ] Add/confirm `docs/BRIEF.md`.
- [ ] Verify model IDs and pricing rates/URLs/dates for all 6 providers.
- [ ] Confirm Meterline CTA destination.
- [ ] Confirm DB choice (Neon vs Supabase) and rate-limit store (Upstash/Vercel KV/DB fallback).
- [ ] Confirm intake LLM model + pricing for cap estimation.
- [ ] Confirm OG image strategy (`@vercel/og` vs static) and `/r/[slug]` indexability.
- [ ] Confirm public share label policy (default: drop free-text labels).
- [ ] Confirm lead retention window and log retention ops owner.
- [ ] Confirm Resend sender domain.
- [ ] Confirm exact Day 1–Day 6 calendar dates and 11:59 PM IST submission date (Day 5 = 2026-12-20, Day 6 = 2026-12-21 logged; Days 1–4 dates still `YYYY-MM-DD`).
- [ ] **Commit-history gate at risk:** the 5+ distinct commit days requirement must be verified against actual `git log` before submission (Days 1–4 were 0-hour exam days with no work claimed).

## Phase Status
- **Phase 1 (Foundation, CI Pipeline & Typed Model Pricing/Tiers Data Layer): Complete (2026-12-21)**
  - Clean `src/` scaffold (`src/app/`, `src/lib/cost-engine/`, `src/lib/validation/`, `src/data/`, `src/components/`, `tests/`), root `app/` moved into `src/app/`, `tsconfig.json` `strict: true` with `@/*` → `./src/*`, `.env.example` (names only), `.gitignore` allowing `!.env.example`.
  - GitHub Actions CI workflow (`.github/workflows/ci.yml`) running `npm ci` → `npm run lint` → `npm run typecheck` → `npm test` on Node 20 with zero required secrets.
  - Typed cost-engine contracts (`src/lib/cost-engine/types.ts`), 18-model 6-provider pricing registry (`src/data/models.ts`, `METERLINE_COMMITTED_DISCOUNT_PCT = 0.20`), and task-type quality tier matrix + routing split assumptions (`src/data/tiers.ts`).
  - Vitest downgraded from `5.1.2` to `3.2.7` (`devDependencies`) for Node 20 CI compatibility; `package.json` `"lint"` fixed from removed `next lint` to `eslint`.
  - Verified green: `npm run lint`, `npm run typecheck`, `npm test` (2 files, 7 tests passed), `npm run build`.
  - **Note:** Pricing entries in `src/data/models.ts` were sourced from official pricing docs retrieved on `2026-12-21`; `PRICING_SOURCES.md` was kept untouched in Phase 1 and still needs manual line-by-line cross-check before submission.

- **Phase 2 (Deterministic Cost Engine & Unit Tests): Complete (2026-12-21)**
  - Extended `src/lib/cost-engine/types.ts` with `LeverKey`, `SavingsTier`, `WorkloadLineInput`, `LeverBreakdown`, `ModelAlternative`, `LineOptimizationResult`, and `WorkloadOptimizationResult`.
  - Implemented pure deterministic sequential lever engine in `src/lib/cost-engine/engine.ts` (`optimizeLine`, `optimizeWorkload`, typed `CostEngineError`) and barrel export `src/lib/cost-engine/index.ts`.
  - Strict non-double-counting lever order: baseline → downgrade (switch active model) → prompt caching (on post-downgrade model, amortized write overhead when applicable) → batch pricing (on remaining post-caching cost) → routing split (on remaining cost when active model is flagship/mid-tier and not `must_stay_frontier`) → Meterline 20% committed discount (strictly on remaining post-lever spend).
  - Added 7 unit tests in `tests/cost-engine.test.ts` (baseline math, downgrade gating, caching, batch + clamping, non-double-counting proof, edge cases, determinism).
  - Verified green: `npm run lint`, `npm run typecheck`, `npm test` (3 files, 14 tests passed), `npm run build`.

- **Phase 3 (Workload Form, Plain-English AI Intake & Results Dashboard): Complete (2026-12-21)**
  - Added Zod validation schemas (`src/lib/validation/workload.ts`, `src/lib/validation/intake.ts`) with model/provider allowlist checks, strict inferred-field booleans, and markdown-fence-safe `parseAndValidateIntakeJson`.
  - Added formatting helpers (`src/lib/format.ts`: `formatUsd`, `formatPct`), prompt builder with delimiter-breakout sanitization (`src/lib/intake-prompt.ts`), and SSR-safe `localStorage` hook (`src/hooks/useWorkloadPersistence.ts`, key `meterline_workload_v1`).
  - Added multi-line editable workload form (`WorkloadForm`, `WorkloadLineCard`, `InferredBadge`) with dynamic provider→model filtering, auto-clearing inferred badges on edit, example preset, reset, and local-draft indicator.
  - Added server-side plain-English AI intake endpoint (`POST /api/intake`, `temperature: 0`, 12s timeout, explicit `503`/`502`/`504`/`422` fallback codes, zero secret leaks) and `PlainEnglishIntake` UI with live counter, example chips, and review banner (never auto-calculates).
  - Added results dashboard (`ResultsView`, `ResultsSummaryHeader`, `LeverBreakdownChart`, `LineBreakdownCard`, `ConditionalCtaBanner`) powered strictly by `optimizeWorkload(lines)`, styled with `docs/UI_UX_DESIGN.md` tokens and `LANDING_COPY.md` hero copy.
  - Added 17 unit tests across `tests/workload-validation.test.ts`, `tests/intake-validation.test.ts`, and `tests/results-format.test.ts`.
  - Verified green: `npm run lint`, `npm run typecheck`, `npm test` (6 files, 31 tests passed), `npm run build` (`/`, `/_not-found`, `ƒ /api/intake`).

- **Phase 4 (Database, Lead Capture, Cost Safety & Shareable Report Loop): Complete (2026-12-21)**
  - Added Postgres DDL (`src/lib/db/schema.sql`: `reports`, `workload_lines`, `leads`, `api_usage_logs`, `daily_llm_spend` + indexes) and parameterized `pg` client (`src/lib/db/index.ts`) with strict allowlisted PII-stripping `serializePublicReport`.
  - Added salted SHA-256 IP hashing, per-IP sliding-window rate limits (`POST /api/intake` 10/10m, `POST /api/leads` 5/10m), and atomic `$5/day` UTC daily LLM spend cap (`src/lib/security/guardrails.ts`), wired into `POST /api/intake`.
  - Added Resend email helper (`src/lib/email/resend.ts`, graceful non-crashing fallback when `RESEND_API_KEY` missing) and API routes: `POST /api/reports`, `GET /api/reports/[slug]`, `POST /api/leads`, `GET /api/health`, `GET /api/og/[slug]` (1200×630 `ImageResponse`).
  - Added public PII-free share page `/r/[slug]` (`generateMetadata` with OG/Twitter cards + Partial Prerender `<Suspense>`) and wired `LeadCaptureModal` + one-click copy share bar into `MeterlineCalculator`.
  - Added unit tests in `tests/security-and-reports.test.ts` (IP hashing, spend cap, PII stripping, lead schema).
  - Verified green: `npm run lint`, `npm run typecheck`, `npm test` (7 files, 35 tests passed), `npm run build` (all 9 routes green incl. `◐ /r/[slug]`).

- **Phase 5 (Deployment Readiness, Security Headers, A11y Polish & Root Docs Sync): Complete (2026-12-21)**
  - Security audit confirmed zero hardcoded secrets, server-only `process.env` access (`NEXT_PUBLIC_APP_URL` only client-facing), `.env*` ignored except `.env.example`, and strict PII stripping on `GET /api/reports/[slug]`, `/r/[slug]`, and `GET /api/og/[slug]`.
  - Added security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`) in `next.config.ts`.
  - Fixed a11y/UX items: explicit `viewport` export in `src/app/layout.tsx`, removed dead `"Edit workload"` button in read-only share mode (`ResultsSummaryHeader` / `ResultsView`), added initial email focus on `LeadCaptureModal` open, and set `role="status" aria-live="polite"` on `PlainEnglishIntake` fallback banner.
  - Verified green: `npm run lint`, `npm run typecheck`, `npm test` (7 files, 35 tests at Phase 5 commit `f09ff1b`), `npm run build` (all 9 routes green).
- **Post-Phase-5 Security Hardening & Full Documentation Sync: Complete (2026-12-21)**
  - Security pass (`ba927c5`): added `Permissions-Policy` and env-aware `Content-Security-Policy` in `next.config.ts`, `escapeHtml` + `http(s):` sanitization in `src/lib/email/resend.ts`, `resolveSafeReportUrl` + `isBodyTooLarge` (`413`) + `POST /api/reports` rate limit (`20 / 10 min`) in `src/lib/security/guardrails.ts`, expanded `.gitignore`, removed 4 unused `public/*.svg` boilerplate files, and added 2 unit tests (**7 files, 37 tests passing**; `npm audit --omit=dev`: **0 prod vulnerabilities**).
  - README upgraded (`cb07377`, `2d56aa0`) with Mermaid diagram, env table, 5 trade-offs, security summary, and deliverable map.
  - Full documentation sync completed across `ARCHITECTURE.md`, `TESTS.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `BUILD_LOG.md`, `RETRO.md`, `DEVLOG.md`, and `docs/PROJECT_STATE.md`. All 13 required root `.md` files present; `GTM.md` (553 words), `UNIT_ECONOMICS.md` (617 words), `METRICS.md` (433 words) verified within limits; `CUSTOMER_CONVERSATIONS.md` preserved as unfilled template for 3 real interviews.

## Next actions (human submission checklist)
- Deploy to Vercel with env vars from `.env.example`, apply `src/lib/db/schema.sql` to Postgres, and verify `GET /api/health`.
- Capture real Lighthouse mobile scores on the deployed URL (`/` and `/r/[slug]`), real screenshots, and demo video link; replace placeholders in `README.md` and `TESTS.md`.
- Complete the 3 real interviews in `CUSTOMER_CONVERSATIONS.md`, fill wall-clock hours in `BUILD_LOG.md`, and review self-ratings in `RETRO.md`.
- Manually spot-check live pricing pages and clear `[RE-VERIFY LIVE PAGE]` tags in `PRICING_SOURCES.md`.
