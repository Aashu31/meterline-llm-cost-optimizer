# Architecture — Meterline LLM Cost Optimizer

> **Status:** Synced with implemented codebase (Phases 1–5)  
> **Last updated:** 2026-12-21  
> **Location:** Repository root (`/ARCHITECTURE.md`)  
> **Companions:** `docs/PRD.md`, `docs/TRD.md`, `docs/DATABASE_SCHEMA.md`, `docs/BACKEND_SCHEMA.md`, `docs/AUTH_AND_AUDIT.md`, `docs/UI_UX_DESIGN.md`  
> **MVP posture:** No login, no accounts. Value before capture. Pure deterministic cost math; LLM only for plain-English intake extraction.

## 1. System Diagram

```mermaid
flowchart LR
    subgraph Browser["Browser (Client)"]
        UI["Next.js App Router UI<br/>/ and /r/[slug]"]
        LS["localStorage<br/>meterline_workload_v1<br/>draft workload lines"]
        ENGINE_CLIENT["Deterministic Cost Engine<br/>src/lib/cost-engine/*<br/>instant client calc"]
        UI --- LS
        UI --- ENGINE_CLIENT
    end

    subgraph Server["Next.js Route Handlers (Node runtime, server-only env)"]
        INTAKE["POST /api/intake<br/>plain-English → JSON lines"]
        REPORTS["POST /api/reports<br/>server re-calc + persist<br/>GET /api/reports/[slug]<br/>PII-stripped snapshot"]
        LEADS["POST /api/leads<br/>save lead + Resend email"]
        OG["GET /api/og/[slug]<br/>1200×630 next/og PNG"]
        HEALTH["GET /api/health<br/>SELECT 1 readiness"]
        GUARDS["src/lib/security/guardrails.ts<br/>salted SHA-256 ip_hash<br/>rate limits + $5/day cap"]
        INT --- GRD
        RPT --- GRD
        LDS --- GRD
    end

    subgraph External["External Services (Server-side only)"]
        LLM["OpenAI-compatible LLM API<br/>intake extraction ONLY<br/>temperature: 0, 12s timeout"]
        PG[("PostgreSQL (pg Pool)<br/>reports · workload_lines<br/>leads · api_usage_logs<br/>daily_llm_spend")]
        RESEND["Resend REST API<br/>transactional report email"]
    end

    UI -->|manual lines / calculate| ENGINE_CLIENT
    UI -->|POST /api/intake| INTAKE
    UI -->|POST /api/reports| REPORTS
    UI -->|POST /api/leads| LEADS
    UI -.->|OG metadata unfurl| OG

    INTAKE -->|guarded fetch, 12s abort| LLM
    INTAKE -->|atomic reserve / reconcile| PG
    REPORTS -->|transaction write| PG
    REPORTS -.->|allowlisted read, no leads join| PG
    LEADS -->|INSERT lead + email_sent_at| PG
    LEADS -->|non-blocking send| RESEND
    OG -.->|allowlisted read| PG
    HEALTH -->|SELECT 1| PG
    GUARDS -.->|sliding window & spend cap| PG
```

**Hard boundaries:**
- `POST /api/intake` is the **only** place an LLM is called.
- All cost math, lever ordering, and recommendations live exclusively in `src/lib/cost-engine/` (zero LLM calls, zero network calls, zero `process.env` reads, zero side effects).
- `GET /api/reports/[slug]`, `/r/[slug]`, and `GET /api/og/[slug]` read exclusively via `getPublicReportBySlug` → `serializePublicReport`, which uses an explicit allowlist and **never** joins `leads` or emits `email`, `companyName`, `role`, `spendBand`, `ip_hash`, or raw free-text labels.

## 2. Implemented Data Flow

1. **Cold arrival (`/`)** — Server-rendered hero (`LANDING_COPY.md`), no login wall. `useWorkloadPersistence` hydrates draft lines from `localStorage` key `meterline_workload_v1` inside a non-blocking effect with Zod recovery on corrupted data.
2. **Intake options**
   - **Manual form (`WorkloadForm` / `WorkloadLineCard`):** 1–20 lines across 6 providers (`openai`, `anthropic`, `google`, `mistral`, `deepseek`, `hosted_open_weight`), 18 models (`src/data/models.ts`), 6 task types, 3 quality requirements, repeated prefix %, batchable %.
   - **Plain-English AI intake (`POST /api/intake`):** `description` trimmed `10–2000` chars. Server applies:
     1. Per-IP sliding-window rate limit (`10 req / 10 min` via salted SHA-256 `ip_hash` in `api_usage_logs`).
     2. Request Zod validation (`intakeRequestSchema`).
     3. Missing `LLM_API_KEY` check → `503 AI_DISABLED`.
     4. Atomic daily spend cap reserve (`DAILY_LLM_SPEND_CAP_USD`, default `5.00`, UTC date PK in `daily_llm_spend`) → `429 DAILY_CAP_REACHED`.
     5. Delimited prompt (`<user_workload>...</user_workload>` with tag stripping) sent via `fetch` (`temperature: 0`, `max_tokens: 1200`, `12_000 ms` `AbortController` timeout).
     6. Post-call usage reconciliation + strict Zod parsing (`parseAndValidateIntakeJson`, strips accidental ```` ```json ```` fences) → `422 INVALID_AI_OUTPUT` on failure.
     7. On `200`, populates the form with `inferredFields` badges and review banner — **never auto-calculates**. Editing any field clears its `Inferred` badge.
3. **Deterministic optimization (`src/lib/cost-engine/engine.ts`)** — Sequential non-double-counting pipeline:
   1. Baseline spend (`currentMonthlyUsd`) at standard list rates on the current model.
   2. Model downgrade (`downgradeUsd`) to cheapest eligible model matching `taskType` × `qualityRequirement` (`must_stay_frontier` stays flagship).
   3. Prompt caching (`cachingUsd`) strictly on the post-downgrade active model (amortized write overhead when `cacheWritePer1M` is present).
   4. Batch pricing (`batchUsd`) strictly on remaining post-caching cost × `batchablePct` × `batchDiscountPct`.
   5. Routing split (`routingUsd`) on remaining cost using `ROUTING_SPLIT_ASSUMPTIONS` when active model is `flagship`/`mid-tier` (suppressed for `must_stay_frontier`).
   6. Meterline committed discount (`committedDiscountUsd`) applying `0.20` strictly to remaining post-lever spend.
   - Invariant enforced & tested: `|currentMonthlyUsd - sum(levers) - optimizedMonthlyUsd| <= 0.01`.
4. **Conditional CTAs (`ConditionalCtaBanner`)** — `savingsTier` classifies `> $1,000/mo` (`"high"`), `< $50/mo` (`"efficient"` honest lean message, no pushy sales CTA), else `"moderate"`.
5. **Save & share (`POST /api/reports`)** — Validates input with `workloadFormSchema`, re-runs `optimizeWorkload` **server-side**, generates 16-char URL-safe slug (`crypto.randomBytes(12).toString("base64url")`), persists `reports` + `workload_lines` in a transaction.
6. **Lead capture (`POST /api/leads`)** — Rate-limited (`5 req / 10 min`), validates with `leadCaptureSchema` (incl. hidden honeypot `website`), inserts into `leads`, sends summary via Resend REST API (`src/lib/email/resend.ts`). Missing `RESEND_API_KEY` or send failure logs safely and still returns `201` with `emailSent: false`.
7. **Public share & OG card** — `/r/[slug]` uses Next.js 16 Partial Prerender (`<Suspense>`), sets `robots: { index: false, follow: false }`, and renders Open Graph / Twitter `summary_large_image` tags pointing to `GET /api/og/[slug]` (`1200×630` `next/og` `ImageResponse`, flexbox-only, zero PII).

## 3. Database Tables (`src/lib/db/schema.sql`)

| Table | Purpose | PII? | Key Indexes |
|---|---|---|---|
| `reports` | Deterministic snapshot totals + `lever_breakdown_json` | No | `reports_slug_uidx` (unique), `reports_created_at_idx` |
| `workload_lines` | Per-line workload specs, recommended model, savings | No (labels replaced on public read) | `workload_lines_report_id_idx` |
| `leads` | Email, optional company/role/spend band, `wants_price_alerts`, `email_sent_at` | **Yes (private only)** | `leads_report_id_idx`, `leads_email_idx` |
| `api_usage_logs` | Operational rate-limit & audit log (`ip_hash`, endpoint, status, cost) | No (salted SHA-256 only) | `api_usage_logs_ip_created_idx` |
| `daily_llm_spend` | Atomic UTC-day spend counter (`cap_usd` default `5.00`) | No | Primary key `date` |

## 4. Security Headers & Cost Safety

| `POST /api/reports` | `20 req / 10 min` per hashed IP (`api_usage_logs`) | `128 KB` body cap (`413`), Zod, server re-calc |
| `POST /api/intake` | `10 req / 10 min` per hashed IP (`api_usage_logs`) | `64 KB` body cap (`413`), `$5/day` atomic cap |
| `POST /api/leads` | `5 req / 10 min` per hashed IP (`api_usage_logs`) | `64 KB` body cap (`413`), honeypot, HTML-escaped Resend |

- `next.config.ts` sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`, and environment-aware `Content-Security-Policy` (no `'unsafe-eval'` in production) on `/:path*`.
- `resolveSafeReportUrl` enforces `http:`/`https:` schemes on `NEXT_PUBLIC_APP_URL` and `escapeHtml` sanitizes Resend HTML templates.
- Parameterized SQL only via `pg.Pool` (`$1, $2, ...`); zero string-interpolated queries.
- All secrets server-only (`DATABASE_URL`, `LLM_API_KEY`, `RESEND_API_KEY`, `IP_HASH_SALT`, `DAILY_LLM_SPEND_CAP_USD`). Only `NEXT_PUBLIC_APP_URL` uses `NEXT_PUBLIC_*`.
- `GET /api/health` runs `SELECT 1` and returns `503` without leaking credentials or stack traces when Postgres is unreachable.

## 5. Scaling to 10,000 Reports / Day (Incremental Upgrades)

- **CDN edge caching:** `/api/reports/[slug]` and `/api/og/[slug]` already emit `s-maxage` / `stale-while-revalidate` headers.
- **Redis rate limits:** Move `api_usage_logs` sliding-window counts to Upstash Redis while keeping `daily_llm_spend` atomic in Postgres.
- **Async email queue:** Enqueue Resend delivery via outbox/queue so `POST /api/leads` never waits on SMTP/API latency.
- **Connection pooling:** Point `DATABASE_URL` at Neon/Supabase PgBouncer transaction pooler.
- **Retention jobs:** Periodically prune `api_usage_logs` older than 30 days and `daily_llm_spend` older than 90 days.
