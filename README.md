<div align="center">

# Meterline LLM Cost Optimizer

**See how much you're overpaying for LLMs — deterministic savings math, zero login.**

[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Vitest-3.2.7-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)
[![CI](https://img.shields.io/github/actions/workflow/status/Aashu31/meterline-llm-cost-optimizer/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/Aashu31/meterline-llm-cost-optimizer/actions/workflows/ci.yml)

Meterline LLM Cost Optimizer is a public, no-login cost-savings calculator for engineering leads and founders managing production LLM API spend. Users paste a plain-English workload description or enter lines manually across 6 providers (18 models) to get an auditable, non-double-counted savings estimate — giving high-savings teams a direct path to talk to Meterline while telling already-lean stacks the honest truth.

[Live Demo](#live-demo-video--screenshots) · [Demo Video](#live-demo-video--screenshots) · [Architecture](#system-architecture) · [Cost Engine](#sequential-non-double-counting-cost-engine) · [Quick Start](#quick-start-local-setup--vercel-deploy) · [Security](#security-privacy--cost-safety) · [Decisions](#decisions-5-key-trade-offs)

</div>

---

## Live Demo, Video & Screenshots

- **Deployed URL:** https://meterline-llm-cost-optimizer-iota.vercel.app
- **Demo Video:** [Watch 44s live walkthrough (`docs/demo/meterline-demo.mp4`)](https://github.com/Aashu31/meterline-llm-cost-optimizer/blob/main/docs/demo/meterline-demo.mp4)

| View | Screenshot | Caption |
|---|---|---|
| **1. Cold Landing & AI Intake** | ![Cold landing page and plain-English AI intake](docs/screenshots/01-landing-intake.png) | Hero copy, optional plain-English AI extractor with example chips, and editable manual workload form. |
| **2. Results & Lever Breakdown** | ![Results dashboard and sequential lever breakdown chart](docs/screenshots/02-results-breakdown.png) | Headline KPIs, sequential 5-lever bar chart, and conditional savings CTA (`>$1,000/mo` vs `<$50/mo`). |
| **3. Top-3 Comparison & Share Card** | ![Top-3 model comparison and public share page](docs/screenshots/03-share-top3.png) | Eligible model tradeoff table alongside read-only `/r/hQFXbb1H_VYeyiSJ` view and dynamic `1200×630` OG/Twitter card. |

> Screenshots and the 44s walkthrough video (`1280×720` H.264 MP4, 1.4 MB, no audio) are real captures from the deployed Vercel production app — zero fabricated links or scores.

---

## All 6 Implemented MVP Features

| # | Feature | Implementation in This Repository |
|---|---|---|
| 1 | **Multi-line Workload Input** | 1–20 lines across 6 providers (`openai`, `anthropic`, `google`, `mistral`, `deepseek`, `hosted_open_weight` — 18 models total), flagship/mid-tier/small badges, 6 task types, 3 quality requirements, and debounced `localStorage` persistence (`meterline_workload_v1`). |
| 2 | **Plain-English AI Intake** | `POST /api/intake` converts a `10–2000` char description into structured lines with strict Zod validation (`parseAndValidateIntakeJson`), displays **Inferred** badges that auto-clear on edit, never auto-calculates, and falls back cleanly to the manual form on failure. |
| 3 | **Deterministic Cost Engine** | Pure TypeScript (`src/lib/cost-engine/`) with zero LLM calls, zero network calls, and zero `process.env` reads. Fixed sequential lever order prevents double-counting and reconciles to `\|current − sum(levers) − optimized\| ≤ $0.01`. |
| 4 | **Results Dashboard** | KPI cards (Current, Optimized, Annual Savings + `%`), lightweight Tailwind/HTML horizontal bar chart, per-line reasoning, Top-3 eligible model comparison table, `>$1,000/mo` walkthrough CTA, and honest `<$50/mo` *"Your stack is already efficient"* banner. |
| 5 | **Lead Capture, DB, Email & Abuse Protection** | Parameterized PostgreSQL storage (`pg`), optional Resend email (`POST /api/leads`), salted SHA-256 IP hashing, sliding-window rate limits (`10/10m` intake, `5/10m` leads, `20/10m` reports), payload caps (`413`), honeypot check, and atomic `$5/day` UTC LLM spend cap. |
| 6 | **Shareable Public Report & OG Card** | `POST /api/reports` re-runs the engine server-side and saves a 16-char `base64url` slug; `/r/[slug]` (`noindex, nofollow`, Partial Prerender) and `GET /api/og/[slug]` (`1200×630` `next/og` PNG) expose zero PII via `serializePublicReport`. |

---

## System Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (Client)"]
        UI["Next.js App Router UI<br/>/ and /r/[slug]"]
        LS["localStorage<br/>meterline_workload_v1"]
        ENG["Deterministic Engine<br/>src/lib/cost-engine/*"]
        UI --- LS
        UI --- ENG
    end

    subgraph Server["Next.js API Routes (Node runtime)"]
        INT["POST /api/intake"]
        RPT["POST /api/reports<br/>GET /api/reports/[slug]"]
        LDS["POST /api/leads"]
        OG["GET /api/og/[slug]"]
        HLT["GET /api/health"]
        GRD["Guardrails<br/>ip_hash · rate limit · $5/day cap"]
        INT --- GRD
        RPT --- GRD
        LDS --- GRD
    end

    subgraph External["External Services (Server-only env)"]
        LLM["OpenAI-compatible LLM<br/>intake extraction ONLY"]
        PG[("PostgreSQL (pg Pool)<br/>reports · workload_lines · leads<br/>api_usage_logs · daily_llm_spend")]
        RSD["Resend REST API"]
    end

    UI -->|instant calc| ENG
    UI -->|POST /api/intake| INT
    UI -->|POST /api/reports| RPT
    UI -->|POST /api/leads| LDS
    UI -.->|OG metadata unfurl| OG

    INT -->|temp 0, 12s abort| LLM
    INT -->|atomic reserve / reconcile| PG
    RPT -->|transaction write / allowlisted read| PG
    LDS -->|INSERT lead| PG
    LDS -->|non-blocking HTML-escaped send| RSD
    OG -.->|allowlisted read| PG
    HLT -->|SELECT 1| PG
    GRD -.->|sliding window & cap| PG
```

> **AI-free math guarantee:** The LLM is called **only** in `POST /api/intake` to extract structured fields from prose. Every dollar amount, lever delta, recommendation, and Top-3 comparison is computed by deterministic TypeScript (`src/lib/cost-engine/engine.ts`), and `POST /api/reports` re-runs the engine server-side so client totals are never trusted.

---

## Sequential Non-Double-Counting Cost Engine

`optimizeLine(input)` evaluates every workload line in a strict, fixed order where each lever operates **only on the remaining spend** from the previous step:

1. **Baseline Monthly Spend (`currentMonthlyUsd`)** — Exact monthly list-price cost from `requestsPerMonth`, `avgInputTokens`, `avgOutputTokens`, and the current model's `inputPer1M` / `outputPer1M`.
2. **Model Downgrade (`downgradeUsd`)** — Picks the cheapest eligible model from `getEligibleModels(taskType, qualityRequirement)` (`must_stay_frontier` stays on `flagship`). Records delta and switches the **active model**.
3. **Prompt Caching (`cachingUsd`)** — Calculated strictly on the **post-downgrade active model** (never the replaced model) when `supportsCaching` and `repeatedPrefixPct > 0`, accounting for amortized cache-write overhead when `cacheWritePer1M` is set.
4. **Batch Pricing (`batchUsd`)** — Applies `batchDiscountPct` strictly to the `batchablePct` share of the **remaining post-caching cost** when `supportsBatch` is true.
5. **Routing Split (`routingUsd`)** — When the active model is still `flagship` or `mid-tier`, `qualityRequirement !== "must_stay_frontier"`, and a cheaper `small` model exists, applies `ROUTING_SPLIT_ASSUMPTIONS` (`easyShare: 0.30`) strictly to remaining spend.
6. **Meterline Committed Capacity (`committedDiscountUsd`)** — Applies flat `METERLINE_COMMITTED_DISCOUNT_PCT` (`0.20`) strictly to the **remaining post-lever list-price spend** (never to the original baseline).

**Verified invariant:** `|currentMonthlyUsd − (downgradeUsd + cachingUsd + batchUsd + routingUsd + committedDiscountUsd) − optimizedMonthlyUsd| <= 0.01`.

Pricing and tier documentation: [`PRICING_SOURCES.md`](PRICING_SOURCES.md) · [`MODEL_TIERS.md`](MODEL_TIERS.md).

---

## Quick Start (Local Setup & Vercel Deploy)

### Prerequisites
- **Node.js 20+** (matches `.github/workflows/ci.yml`)
- **npm**
- **PostgreSQL** (Neon, Supabase, or local Postgres) — *optional for local calculation; required for save/share, leads, rate limits, and DB-backed spend cap.*

### 1. Clone, Install & Configure

```bash
git clone https://github.com/Aashu31/meterline-llm-cost-optimizer.git
cd meterline-llm-cost-optimizer
npm ci
cp .env.example .env.local
```

### 2. Apply Database Schema

```bash
psql "$DATABASE_URL" -f src/lib/db/schema.sql
```

Creates 5 tables (`reports`, `workload_lines`, `leads`, `api_usage_logs`, `daily_llm_spend`) with constraints and indexes.

### 3. Run Locally & Verify

```bash
npm run dev        # http://localhost:3000 (works even without DB/LLM/Resend keys)
npm run lint       # ESLint flat config
npm run typecheck  # tsc --noEmit (strict: true)
npm test           # Vitest (37 tests across 7 files)
npm run build      # Next.js 16 production build (Turbopack)
```

### Environment Variables (`.env.example`)

Names only — never commit real secrets or `.env.local`:

| Variable | Required? | Purpose | Default |
|---|---|---|---|
| `DATABASE_URL` | For persistence/caps | PostgreSQL connection string (server-only) | — |
| `LLM_API_KEY` | Optional | API key for `POST /api/intake` (`503 AI_DISABLED` if unset) | — |
| `LLM_BASE_URL` | Optional | OpenAI-compatible API base URL (server-only) | `https://api.openai.com/v1` |
| `LLM_MODEL` | Optional | Intake extraction model ID (server-only) | `gpt-4o-mini` |
| `RESEND_API_KEY` | Optional | Resend API key for report emails (leads still save if unset) | — |
| `IP_HASH_SALT` | Recommended (prod) | Salt for SHA-256 IP hashing (prod warns if unset) | `meterline-dev-salt` (dev fallback) |
| `DAILY_LLM_SPEND_CAP_USD` | Optional | Hard UTC-day spend cap for AI intake | `5.00` |
| `NEXT_PUBLIC_APP_URL` | Recommended (prod) | Canonical `http(s)://` base URL for share links (non-secret) | Request origin |

### Deploy to Vercel

1. Import `Aashu31/meterline-llm-cost-optimizer` into Vercel.
2. Set the environment variables above in **Project Settings → Environment Variables** (use a strong random `IP_HASH_SALT` and your production `NEXT_PUBLIC_APP_URL`).
3. Run `src/lib/db/schema.sql` once against your production Postgres database.
4. Deploy and confirm `GET /api/health` returns `200` with `{"ok":true,"status":"healthy","db":"connected"}`.
5. Run Lighthouse Mobile on `/` and `/r/[slug]` and record scores in [`TESTS.md`](TESTS.md).

---

## Security, Privacy & Cost Safety

Verified in our completed security hardening & hygiene audit:

- **Hard `$5/day` LLM spend cap (`daily_llm_spend`):** Atomic conditional `UPDATE` checks `total_cost_usd + $estimate <= cap_usd` before any LLM call (`429 DAILY_CAP_REACHED`), then reconciles actual usage post-call.
- **Salted SHA-256 IP hashing & per-IP rate limiting:** Raw IPs are never stored. Sliding-window limits backed by `api_usage_logs` guard `POST /api/intake` (`10 / 10 min`), `POST /api/leads` (`5 / 10 min`), and `POST /api/reports` (`20 / 10 min`), returning `429 RATE_LIMITED` + `Retry-After`.
- **Input caps & prompt-injection defense:** Intake `description` is bounded to `10–2000` chars, wrapped in `<user_workload>...</user_workload>` with breakout tags stripped (`sanitizeIntakeText`), `temperature: 0`, `max_tokens: 1200`, and a `12s` `AbortController` timeout. Route handlers enforce `Content-Length` caps (`413 PAYLOAD_TOO_LARGE`: `64 KB` intake/leads, `128 KB` reports).
- **Strict Zod validation, parameterized SQL & XSS protection:** Every API boundary uses strict Zod schemas; all DB access uses `$1, $2, ...` parameterized `pg` queries (zero string concatenation). Zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function` in `src/`. Resend HTML emails pass through `escapeHtml` and `http(s):`-only URL sanitization.
- **Strict PII stripping:** `GET /api/reports/[slug]`, `/r/[slug]`, and `GET /api/og/[slug]` never join `leads` and run through `serializePublicReport`, stripping `email`, `companyName`, `role`, `spendBand`, `ip_hash`, and raw free-text labels. `/r/[slug]` sets `robots: { index: false, follow: false }`.
- **Security headers (`next.config.ts`):** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`, and environment-aware `Content-Security-Policy` (no `'unsafe-eval'` in production; compatible with Next.js hydration and `GET /api/og/[slug]`).
- **Dependency audit:** `npm audit --omit=dev` reports **0 production vulnerabilities** (full `npm audit` shows 3 dev-only advisories in `vitest@3.2.7` requiring a breaking major upgrade to Vitest 5 / Node `>=22.12`).

---

## Decisions (5 Key Trade-Offs)

| # | Decision | Alternative Considered | Why We Chose This |
|---|---|---|---|
| 1 | **Deterministic TypeScript engine** (`src/lib/cost-engine/`) | Asking an LLM to estimate savings | Guarantees reproducible, auditable math with zero hallucinated numbers, instant client calculation, and zero LLM spend on math. |
| 2 | **No-login public share flow + `localStorage` drafts** | Requiring account signup before results | Cold traffic leaves login walls before seeing value; email capture happens strictly *after* results, and drafts stay browser-local until saved. |
| 3 | **Sequential lever order (downgrade → caching → batch → routing → 20% last)** | Summing independent % discounts off baseline | Independent stacking double-counts savings (e.g., claiming GPT-4o caching savings after downgrading). Running-total math keeps every dollar reconciled within `$0.01`. |
| 4 | **Postgres-backed `$5/day` cap + parameterized `pg` pool** | Adding Upstash Redis + a full ORM | Eliminates extra infra for MVP while keeping atomic single-statement spend-cap reservations (`UPDATE ... WHERE total_cost_usd + $2 <= cap_usd`) and zero SQL injection risk. |
| 5 | **Graceful manual fallback over aggressive LLM retries** | Automatic retry loops on timeout/422/5xx | Retries burn the `$5/day` cap and stall users; typed error responses (`503`/`504`/`502`/`422`/`429`) with preserved text keep the manual calculator immediately usable. |

---

## Testing & Quality Gates

**Run command:** `npm test` (Vitest `3.2.7` — **7 test files · 37 tests passing**).

| Test File | Tests | Coverage |
|---|---:|---|
| `tests/smoke.test.ts` | 1 | Loads ≥ 18 models and verifies `METERLINE_COMMITTED_DISCOUNT_PCT === 0.2`. |
| `tests/data-integrity.test.ts` | 6 | 6 providers × 3 tiers, unique IDs, non-negative prices, HTTPS `sourceUrl`, ISO `checkedDate`, routing splits, every `taskType × qualityRequirement` cell. |
| `tests/cost-engine.test.ts` | 7 | Baseline math, downgrade & `must_stay_frontier` gating, caching & batch rules, **non-double-counting proof**, `0`-request / `efficient` / `high` / `UNKNOWN_MODEL` edges, determinism. |
| `tests/workload-validation.test.ts` | 6 | Valid/invalid `workloadFormSchema` (empty, negative, non-int, `>100%`, unknown `modelId`, provider mismatch, `>20` lines). |
| `tests/intake-validation.test.ts` | 7 | `intakeRequestSchema` (`10–2000` chars), `parseAndValidateIntakeJson` (raw, ```` ```json ````-fenced, malformed, hallucinated model ID, out-of-range %), delimiter stripping. |
| `tests/results-format.test.ts` | 4 | `formatUsd` and `formatPct` edge cases (`0`, `-0`, `NaN`, `Infinity`, divide-by-zero, rounding). |
| `tests/security-and-reports.test.ts` | 6 | Salted IP hashing, `isDailySpendCapExceeded`, `serializePublicReport` PII stripping, `leadCaptureSchema` + honeypot, `escapeHtml`, and `isBodyTooLarge`. |

- **CI workflow:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on push/PR to `main` (Node 20, npm cache): `npm ci` → `npm run lint` → `npm run typecheck` → `npm test` (zero secrets required).
- **Lighthouse Mobile targets (record live URL scores in [`TESTS.md`](TESTS.md)):** Performance `≥ 85` · Accessibility `≥ 90` · Best Practices `≥ 90`.

---

## Project Structure & Required Deliverables Map

<details>
<summary><strong>Directory tree (<code>src/</code>, <code>tests/</code>, <code>.github/</code>)</strong></summary>

```text
.github/
  workflows/ci.yml
src/
  app/
    api/
      health/route.ts
      intake/route.ts
      leads/route.ts
      og/[slug]/route.tsx
      reports/route.ts
      reports/[slug]/route.ts
    r/[slug]/page.tsx
    globals.css
    layout.tsx
    page.tsx
  components/
    MeterlineCalculator.tsx
    results/
      ConditionalCtaBanner.tsx
      LeadCaptureModal.tsx
      LeverBreakdownChart.tsx
      LineBreakdownCard.tsx
      ResultsSummaryHeader.tsx
      ResultsView.tsx
    workload/
      InferredBadge.tsx
      PlainEnglishIntake.tsx
      WorkloadForm.tsx
      WorkloadLineCard.tsx
  data/
    models.ts
    tiers.ts
  hooks/
    useWorkloadPersistence.ts
  lib/
    cost-engine/
      engine.ts
      index.ts
      types.ts
    db/
      index.ts
      schema.sql
    email/resend.ts
    security/guardrails.ts
    validation/
      intake.ts
      report.ts
      workload.ts
    format.ts
    intake-prompt.ts
tests/
  cost-engine.test.ts
  data-integrity.test.ts
  intake-validation.test.ts
  results-format.test.ts
  security-and-reports.test.ts
  smoke.test.ts
  workload-validation.test.ts
```

</details>

### Repo-Root Deliverable Map

| Category | File | Purpose |
|---|---|---|
| Engineering | [`ARCHITECTURE.md`](ARCHITECTURE.md) | System diagram, data flow, DB schema summary, security, and scaling to 10k reports/day |
| Engineering | [`BUILD_LOG.md`](BUILD_LOG.md) | Daily build progress log |
| Engineering | [`RETRO.md`](RETRO.md) | Build retrospective template & reflections |
| Engineering | [`TESTS.md`](TESTS.md) | Exact test inventory, CLI commands, and pre-submission manual checklist |
| Engineering | [`PRICING_SOURCES.md`](PRICING_SOURCES.md) | Per-provider pricing audit trail & verification checklist |
| Engineering | [`MODEL_TIERS.md`](MODEL_TIERS.md) | Tier definitions, 6-task quality matrix, routing split, and judgment notes |
| Engineering | [`PROMPTS.md`](PROMPTS.md) | Intake system prompt, untrusted-data framing, and iteration log template |
| Product & GTM | [`GTM.md`](GTM.md) | ICP, trigger moment, channels, and first-100 zero-paid plan |
| Product & GTM | [`UNIT_ECONOMICS.md`](UNIT_ECONOMICS.md) | LTV, CAC, break-even funnel, and path to `$1M` ARR |
| Product & GTM | [`CUSTOMER_CONVERSATIONS.md`](CUSTOMER_CONVERSATIONS.md) | Empty template for 3 real LLM-API buyer interviews (no fabrication) |
| Product & GTM | [`LANDING_COPY.md`](LANDING_COPY.md) | Hero headline, subheadline, CTA, mocked-label block, and FAQ |
| Product & GTM | [`METRICS.md`](METRICS.md) | North Star, 3 input metrics, event schema, and Week-8 pivot threshold |

*Detailed supporting specs live in `docs/` (`PRD.md`, `TRD.md`, `UI_UX_DESIGN.md`, `DATABASE_SCHEMA.md`, `BACKEND_SCHEMA.md`, `AUTH_AND_AUDIT.md`, `GOVERNANCE.md`, `PROJECT_STATE.md`).*
