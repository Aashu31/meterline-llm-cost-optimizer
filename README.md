# Meterline LLM Cost Optimizer

A no-login LLM cost-savings calculator for founders and engineering teams paying for production LLM APIs. Paste a plain-English workload description or enter lines manually to see deterministic, non-double-counted savings across model downgrades, prompt caching, batch pricing, easy-request routing, and Meterline's 20% committed capacity discount.

## Live Demo & Artifacts

- **Deployed URL:** `[DEPLOYED_URL — deploy to Vercel and paste live URL here]`
- **Demo Video (Loom / walkthrough):** `[DEMO_VIDEO_URL — record and paste link here]`
- **Screenshots:**
  - `[SCREENSHOT_1 — Landing & Plain-English Intake]`
  - `[SCREENSHOT_2 — Workload Form with Inferred Badges]`
  - `[SCREENSHOT_3 — Results Dashboard & Sequential Lever Breakdown]`
  - `[SCREENSHOT_4 — Public Share Page (/r/[slug]) / OG Preview]`

## Key Features

- **No-login cold arrival:** Draft workloads persist locally in `localStorage` (`meterline_workload_v1`).
- **Deterministic cost engine (`src/lib/cost-engine/`):** Pure TypeScript with zero LLM or network calls; strict sequential lever order prevents double-counting (`downgrade → caching → batch → routing → 20% committed discount`).
- **6 providers, 18 models (`src/data/models.ts`):** OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Hosted Open-Weight (Llama on Groq/Together), each with flagship, mid-tier, and small tiers.
- **Guarded AI intake (`POST /api/intake`):** Optional plain-English extraction with `temperature: 0`, delimiter-breakout sanitization, strict Zod validation, inferred-field badges, 12s timeout, per-IP rate limiting, hard `$5/day` UTC spend cap, and graceful manual fallback.
- **Lead capture & PII-free sharing:** Server-recalculated reports persisted to Postgres (`POST /api/reports`), optional Resend email delivery (`POST /api/leads`), public read-only share pages (`/r/[slug]`), and dynamic `1200×630` Open Graph PNG cards (`GET /api/og/[slug]`).

## Quick Start

### 1. Install & Run Locally

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The calculator runs completely client-side even without `DATABASE_URL`, `LLM_API_KEY`, or `RESEND_API_KEY` set (AI intake returns a clean fallback banner pointing to the manual form).

### 2. Provision Postgres (Optional for Local Calc, Required for Save/Share/Leads)

Run `src/lib/db/schema.sql` against your PostgreSQL database (Neon, Supabase, or local Postgres):

```bash
psql "$DATABASE_URL" -f src/lib/db/schema.sql
```

### 3. Verify Locally (Mirrors CI)

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### 4. Deploy to Vercel

1. Import this GitHub repo into Vercel.
2. Add the environment variables from the table below in **Project Settings → Environment Variables**.
3. Run `src/lib/db/schema.sql` once against your production Postgres database.
4. Deploy and verify `GET /api/health` returns `200` with `db: "connected"`.

## Environment Variables

Copy `.env.example` to `.env.local` (never commit `.env*` secret files):

| Variable | Required? | Scope | Purpose |
|---|---|---|---|
| `DATABASE_URL` | For save/share/leads/caps | Server | PostgreSQL connection string (Neon / Supabase / local PG) |
| `LLM_API_KEY` | Optional | Server | API key for plain-English intake (`503 AI_DISABLED` if unset) |
| `LLM_BASE_URL` | Optional | Server | OpenAI-compatible base URL (defaults to `https://api.openai.com/v1`) |
| `LLM_MODEL` | Optional | Server | Extraction model ID (defaults to `gpt-4o-mini`) |
| `RESEND_API_KEY` | Optional | Server | Resend API key for report emails (leads still save if unset) |
| `IP_HASH_SALT` | Recommended | Server | Salt for SHA-256 IP hashing in `api_usage_logs` |
| `DAILY_LLM_SPEND_CAP_USD` | Optional | Server | Hard UTC-day spend cap for AI intake (default `5.00`) |
| `NEXT_PUBLIC_APP_URL` | Recommended | Client/Server | Canonical base URL for share links (non-secret) |

## Decisions (Key Trade-Offs)

1. **Deterministic TypeScript engine instead of LLM-estimated math:** LLMs are restricted exclusively to `POST /api/intake` parsing; all pricing, lever order, and recommendations run in pure TypeScript (`src/lib/cost-engine/`). This makes results auditable, reproducible, instant, and mathematically safe from double-counting.
2. **Parameterized `pg` pool over a heavy ORM:** Using `pg` with explicit parameterized SQL (`$1, $2, ...`) and `src/lib/db/schema.sql` keeps the serverless bundle lightweight, works identically across Neon/Supabase/local Postgres, and enables single-statement atomic spend-cap updates (`daily_llm_spend`) without ORM abstraction leaks.
3. **Graceful degradation over hard env coupling:** Missing `LLM_API_KEY` returns `503 AI_DISABLED` with a manual-form fallback; missing `RESEND_API_KEY` still saves leads and returns the share link (`emailSent: false`); `localStorage` keeps the calculator 100% functional without a database.
4. **Pure HTML/Tailwind horizontal bar chart instead of Recharts:** Avoids adding a large charting dependency just for one 5-bar sequential breakdown, protecting mobile Lighthouse performance and accessibility while remaining readable at `320px`.
5. **Strict PII stripping by construction:** Free-text workload labels, `email`, `companyName`, `role`, `spendBand`, and `ip_hash` are never selected or serialized by public routes (`GET /api/reports/[slug]`, `/r/[slug]`, `GET /api/og/[slug]`), enforced via `serializePublicReport` and unit-tested in `tests/security-and-reports.test.ts`.

## Documentation Map

- **Engineering:** `ARCHITECTURE.md`, `TESTS.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `BUILD_LOG.md`, `DEVLOG.md`, `RETRO.md`
- **Product & GTM:** `GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md`, `CUSTOMER_CONVERSATIONS.md`
- **Detailed specs:** `docs/` (`PRD.md`, `TRD.md`, `UI_UX_DESIGN.md`, `DATABASE_SCHEMA.md`, `BACKEND_SCHEMA.md`, `AUTH_AND_AUDIT.md`, `GOVERNANCE.md`, `PROJECT_STATE.md`)
