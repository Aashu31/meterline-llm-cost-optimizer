# Meterline LLM Cost Optimizer

> **Status:** Implementation in progress — see [`BUILD_LOG.md`](./BUILD_LOG.md) for day-by-day progress. Pricing/model placeholders in [`PRICING_SOURCES.md`](./PRICING_SOURCES.md) / [`MODEL_TIERS.md`](./MODEL_TIERS.md) must be verified before submission.

## 1. Project Title & Pitch

**Meterline LLM Cost Optimizer** is a free, no-login calculator that shows AI-native teams exactly how much they could save on LLM spend — model downgrades, routing, prompt caching, batch pricing, and Meterline's 20% committed discount — from their own workload numbers in under a minute. It is built for technical founders and platform engineers arriving cold from a tweet, Hacker News, or newsletter who need a credible, numbers-first estimate they can act on or share. For Meterline (the vendor behind this take-home), it is a lead-generation surface: value is delivered first with deterministic math, then high-savings users (> $1,000/mo) are offered Meterline committed pricing while already-efficient users (< $50/mo) get an honest "you're running lean" answer instead of a sales push.

## 2. Live Demo & Visuals

- **Live demo:** [DEPLOYED_URL]
- **Demo video:** [DEMO_VIDEO_URL]
- **CI:** ![CI]([CI_BADGE_URL]) <!-- replace with the GitHub Actions badge for .github/workflows/ci.yml on main -->

### Screenshots

<!-- Replace each placeholder below with a real screenshot (1200px+ wide) before submission. Keep numbers legible; use sample/example data only. -->

#### Landing / Intake
![Landing and intake screen]([SCREENSHOT_LANDING_INTAKE_URL])
*Caption: Cold landing with plain-English AI intake + manual multi-line workload form (no login).*

#### Results Breakdown
![Results breakdown screen]([SCREENSHOT_RESULTS_URL])
*Caption: Headline KPIs, lever-contribution chart, per-line breakdown, and top-3 model comparison.*

#### Public Share Card
![Public share report and OG card]([SCREENSHOT_SHARE_CARD_URL])
*Caption: Public `/r/[slug]` report (PII-stripped) and its 1200×630 Open Graph / Twitter card.*

## 3. Core Features Summary

1. **Multi-line workload input** — model 1–20 workload lines across 6 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, hosted open-weight Llama on Groq/Together) × flagship/mid/small tiers, with draft persistence in `localStorage`.
2. **Plain-English AI intake** — describe your workload in words; the server extracts structured lines (`POST /api/intake`) with strict Zod validation, visible *inferred-field* markers, edit-before-calculate review, and a manual-form fallback on any failure. This is the **only** place an LLM is used.
3. **Deterministic cost engine** — pure TypeScript math (no LLM) applying levers in a fixed, non-double-counting sequence: model downgrade → routing split → prompt caching → batch pricing → Meterline 20% committed discount (last, on the optimized subtotal).
4. **Results breakdown** — headline KPIs (current / optimized / monthly + annual savings), per-line current→recommended savings with reasons, top-3 model comparison, and a lever-contribution chart that reconciles to the total.
5. **Lead capture + transactional email** — post-results email capture persisted to Postgres, report sent via Resend, with honeypot + per-IP rate limiting; email failure never blocks saving/sharing.
6. **Shareable public report** — unguessable `/r/[slug]` URL serving a PII-stripped snapshot with a dynamic 1200×630 Open Graph/Twitter card (no email, IP, or raw intake text).

**Stack in one line:** Next.js (App Router) + React + TypeScript + Tailwind CSS + Zod + Recharts, serverless Route Handlers on Vercel, Postgres (Neon/Supabase) via Drizzle/Prisma, Resend email, Vitest + GitHub Actions CI. See [`ARCHITECTURE.md`](./ARCHITECTURE.md).

## 4. Quick Start

### Prerequisites
- Node.js 20+ and pnpm 9+
- Postgres database (Neon or Supabase) **[VERIFY final pick]** — or a local Postgres for development
- Resend account + verified sender domain **[VERIFY]** (transactional email)
- LLM API key for AI intake **[VERIFY provider/model]** — the manual calculator works without it (intake returns unavailable → manual fallback)

### Install & run locally
```bash
git clone [REPO_URL]
cd [REPO_DIR]
pnpm install --frozen-lockfile

# Create your local env file from the template (names only — never commit real secrets)
cp .env.example .env.local
# ...fill in the variables from the table below...

# Apply database migrations (reports, workload_lines, leads, api_usage_logs, daily_llm_spend)
pnpm db:migrate   # [VERIFY script name once ORM is scaffolded — see docs/DATABASE_SCHEMA.md]

pnpm dev          # http://localhost:3000
```

Quality gates (must be green before merging):
```bash
pnpm lint && pnpm typecheck && pnpm test -- --run && pnpm build
```
See [`TESTS.md`](./TESTS.md) for the full test inventory and manual verification checklist.

### Deployment (Vercel)
1. Push the repo to GitHub; in Vercel, **Import Project** and select the repository (framework preset: Next.js).
2. Add every environment variable from the table below in **Settings → Environment Variables** (Production + Preview as needed). Secrets are server-only — never prefix secrets with `NEXT_PUBLIC_`.
3. Point `DATABASE_URL` at your Neon/Supabase Postgres and apply migrations to that database.
4. Deploy. After the first deploy, verify `GET /api/health` returns `200` with `db: "connected"`, run a full cold-arrival flow (intake → results → capture → share), and run Lighthouse mobile on the deployed URL (Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90 — see [`TESTS.md`](./TESTS.md) §3).
5. Replace `[DEPLOYED_URL]` at the top of this README with the production URL.

### Environment Variables
Names only — **zero real secrets in this repo**. Copy `.env.example` to `.env.local` / Vercel env settings and fill in values via your secret manager.

| Name | Required | Secret | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | Yes | Postgres connection string (Neon/Supabase) **[VERIFY final provider]** |
| `LLM_API_KEY` | Yes, for AI intake | Yes | Intake-model API key (server-only). Manual calculator works without it |
| `RESEND_API_KEY` | Yes | Yes | Resend transactional email key (server-only) |
| `IP_HASH_SALT` | Yes | Yes | Long random salt for salted SHA-256 IP hashing (`ip_hash`) |
| `LLM_DAILY_SPEND_CAP_USD` | No (default `5`) | No | Hard daily LLM spend cap for `/api/intake` (UTC, via `daily_llm_spend`) |
| `APP_BASE_URL` | Yes | No | Public base URL used to build share links (`${APP_BASE_URL}/r/${slug}`) |
| `RATE_LIMIT_INTAKE_PER_HOUR` | No | No | Intake rate limit per IP per hour (default 10) |
| `RATE_LIMIT_LEADS_PER_HOUR` | No | No | Lead-capture rate limit per IP per hour (default 5) **[VERIFY exact names if implemented differently]** |
| `RATE_LIMIT_REPORTS_PER_HOUR` | No | No | Report-creation rate limit per IP per hour (default 20) **[VERIFY exact names]** |
| Rate-limit store credentials (e.g. `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) | If Redis store used | Yes | Upstash Redis / Vercel KV credentials **[VERIFY final store; DB-counter fallback needs none]** |

## 5. Decisions (5 Trade-Offs)

1. **Deterministic engine vs. LLM-generated math.** All pricing, lever deltas, and recommendations come from pure TypeScript over a versioned, source-checked pricing config; the LLM only extracts workload parameters from prose. *Why:* LLM arithmetic is non-reproducible, unauditable, and prone to double-counting — unacceptable for a FinOps number users share internally. *Cost:* extraction errors are possible, mitigated by strict Zod validation, inferred-field badges, and mandatory edit-before-calculate review.
2. **No-login public model vs. accounts.** No users, passwords, or sessions; identity is requested only as a post-results email for lead capture, and reports are protected by an unguessable slug instead. *Why:* cold traffic from tweets/HN converts only if value arrives before any wall, and account lifecycle is pure attack surface + scope for a read-mostly snapshot tool. *Cost:* no saved-workspace sync or history — drafts live in `localStorage`, persistence happens per report/lead.
3. **Fixed sequential lever order (non-double-counting).** Levers apply in one order — downgrade → routing split → prompt caching (on the *target* model) → batch pricing → Meterline 20% last on the optimized subtotal — with each delta measured against the running total. *Why:* it guarantees the chart sums to the headline savings and each dollar is discounted once; any other order (e.g. caching the replaced flagship model) silently overstates savings. *Cost:* the engine cannot cherry-pick the "best" order per workload; users see the fixed, explainable sequence instead.
4. **Postgres-backed atomic `$5/day` LLM cap.** The daily intake spend cap lives in `daily_llm_spend` (UTC date key) with a pre-call conditional reserve and post-call reconciliation on every `/api/intake` request. *Why:* a hard, race-safe ceiling prevents a viral launch (or abuse) from burning unbounded LLM spend, with zero extra infrastructure. *Cost:* one DB round-trip per intake and a small conservative over-reserve; at scale this moves to Redis counters with Postgres as source of truth (see `ARCHITECTURE.md` §5).
5. **Manual fallback over retry loops.** Any intake failure (timeout, invalid JSON, schema fail, rate limit, cap) fails closed to the manual form with a non-blocking banner; there are no automatic retries beyond one transient provider-429 retry within budget. *Why:* retries burn the capped budget, add latency, and can loop on deterministic bad input — while the manual calculator is instant and always available. *Cost:* some users who would have succeeded on a retry must type numbers manually; mitigated by preserving their text and pre-focusing the form.

## 6. Documentation Map

### Root engineering & delivery docs
| Doc | Purpose | Status |
|---|---|---|
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | System diagram, data flow, stack rationale, cost/latency bounds, scaling path | Present |
| [`BUILD_LOG.md`](./BUILD_LOG.md) | Day-by-day build evidence (must match git history, ≥5 distinct days) | Pending (Step 3/Day 6) |
| [`RETRO.md`](./RETRO.md) | Retrospective: what worked, trade-offs, next steps | Pending (Step 3/Day 6) |
| [`TESTS.md`](./TESTS.md) | How to run tests (unit/watch/lint/typecheck/CI), ≥8-test inventory, manual checklists (cap/PII/Lighthouse) | Present (suite planned) |
| [`PRICING_SOURCES.md`](./PRICING_SOURCES.md) | Per-provider pricing audit trail (official URLs + checked dates; placeholders until verified) | Present (template) |
| [`MODEL_TIERS.md`](./MODEL_TIERS.md) | Tier definitions, 6-task-type quality matrix, benchmark citation placeholders, routing/judgment notes | Present (template) |
| [`PROMPTS.md`](./PROMPTS.md) | Intake system prompt (full text), JSON/Zod output schema, rationale, fallback rules, iteration log | Present (iterations pending Day 2/6) |

### Root entrepreneurial docs (Step 3)
| Doc | Purpose | Status |
|---|---|---|
| [`GTM.md`](./GTM.md) | Go-to-market: ICP, channels, lead-gen motion | Pending (Step 3) |
| [`UNIT_ECONOMICS.md`](./UNIT_ECONOMICS.md) | Unit economics with explicit, reproducible assumptions | Pending (Step 3) |
| [`CUSTOMER_CONVERSATIONS.md`](./CUSTOMER_CONVERSATIONS.md) | Real customer interview log only — no fabricated conversations | Pending (Step 3) |
| [`LANDING_COPY.md`](./LANDING_COPY.md) | Landing-page copy (headline, subhead, CTAs) | Pending (Step 3) |
| [`METRICS.md`](./METRICS.md) | Product/lead-gen metrics definitions and targets | Pending (Step 3) |

### Specs under `docs/`
[`BRIEF.md`](./docs/BRIEF.md) (canonical brief — add when available) · [`PRD.md`](./docs/PRD.md) · [`TRD.md`](./docs/TRD.md) · [`UI_UX_DESIGN.md`](./docs/UI_UX_DESIGN.md) · [`FLOW_STRUCTURE.md`](./docs/FLOW_STRUCTURE.md) · [`DATABASE_SCHEMA.md`](./docs/DATABASE_SCHEMA.md) · [`BACKEND_SCHEMA.md`](./docs/BACKEND_SCHEMA.md) · [`AUTH_AND_AUDIT.md`](./docs/AUTH_AND_AUDIT.md) · [`GOVERNANCE.md`](./docs/GOVERNANCE.md) · [`IMPLEMENTATION_PLAN.md`](./docs/IMPLEMENTATION_PLAN.md) · [`TASK_BREAKDOWN.md`](./docs/TASK_BREAKDOWN.md) · [`PROJECT_STATE.md`](./docs/PROJECT_STATE.md)
