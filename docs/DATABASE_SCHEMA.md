# Database Schema — Meterline LLM Cost Optimizer

> **Status:** Draft (implementation-ready)  
> **Last updated:** 2026-12-20  
> **Companions:** `docs/PRD.md`, `docs/TRD.md`, `docs/UI_UX_DESIGN.md`, `docs/FLOW_STRUCTURE.md`, `docs/BACKEND_SCHEMA.md`, `docs/AUTH_AND_AUDIT.md`  
> **DB target:** PostgreSQL (Neon or Supabase) **[VERIFY final pick]**. Migrations via Drizzle/Prisma **[VERIFY]**.

## 1. Design Principles

- **No user accounts (MVP).** No `users`/password/session tables.
- **PII isolation.** PII (`email`, optional `company_name`, `role`) lives only in `leads`. Public reads use `reports` + `workload_lines` projections and never join/expose lead PII.
- **Public share by unguessable slug.** `reports.slug` is the only public identifier.
- **Deterministic snapshot.** Report stores computed totals + lever breakdown JSON so `/r/[slug]` renders the saved snapshot (no recalculation drift).
- **Cost safety auditability.** `api_usage_logs` and `daily_llm_spend` support rate limiting and the hard $5/day LLM cap.
- **Money as numeric.** Use `numeric(12,4)` for USD amounts (cents-accurate; sub-cent internal precision). Round for display.

## 2. ER Diagram (Mermaid)

```mermaid
erDiagram
    REPORTS ||--o{ WORKLOAD_LINES : "has many"
    REPORTS ||--o{ LEADS : "captures (optional)"
    API_USAGE_LOGS }o..|| DAILY_LLM_SPEND : "aggregates into (by UTC date)"

    REPORTS {
        uuid id PK
        text slug UK "public, unguessable"
        char_3 currency "USD"
        numeric current_monthly_usd
        numeric optimized_monthly_usd
        numeric annual_savings_usd
        jsonb lever_breakdown_json
        boolean is_public
        timestamptz created_at
    }

    WORKLOAD_LINES {
        uuid id PK
        uuid report_id FK
        text label
        text provider
        text model
        integer requests_per_month
        integer avg_input_tokens
        integer avg_output_tokens
        text task_type
        text quality_tier
        numeric repeated_prefix_pct
        numeric batchable_pct
        jsonb inferred_fields_json
        text recommended_model
        numeric savings_usd
    }

    LEADS {
        uuid id PK
        uuid report_id FK
        citext email "PII - private only"
        text company_name "PII - optional"
        text role "PII - optional"
        text spend_band "optional"
        timestamptz email_sent_at
        boolean wants_price_alerts
        timestamptz created_at
    }

    API_USAGE_LOGS {
        uuid id PK
        text ip_hash "salted SHA-256, not raw IP"
        text endpoint
        smallint status_code
        integer tokens_used
        numeric estimated_cost_usd
        timestamptz created_at
    }

    DAILY_LLM_SPEND {
        date date PK "UTC day"
        integer total_requests
        numeric total_cost_usd
        numeric cap_usd "default 5.00"
        timestamptz updated_at
    }
```

**Relationship notes:**
- `reports` 1—N `workload_lines` (required; a report has 1..20 lines).
- `reports` 1—N `leads` (optional; normally 0..1, but model allows re-capture without breaking history). Public report views never read this table.
- `api_usage_logs` has no FK to `daily_llm_spend`; daily totals are maintained atomically by application logic keyed by UTC `date` (aggregation relationship, not FK).
- No raw IP or raw intake text is stored. No PII columns on `reports`/`workload_lines`.

## 3. PostgreSQL DDL (Ready to Run)

```sql
-- Enable extensions (run once; Supabase/Neon support these)
CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS citext;     -- case-insensitive email

-- ---------------------------------------------------------------------------
-- reports: public shareable deterministic snapshot (NO PII)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reports (
    id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug                    text NOT NULL,
    currency                char(3) NOT NULL DEFAULT 'USD',
    current_monthly_usd     numeric(12,4) NOT NULL CHECK (current_monthly_usd >= 0),
    optimized_monthly_usd   numeric(12,4) NOT NULL CHECK (optimized_monthly_usd >= 0),
    annual_savings_usd      numeric(12,4) NOT NULL CHECK (annual_savings_usd >= 0),
    lever_breakdown_json    jsonb NOT NULL DEFAULT '{}'::jsonb,
    is_public               boolean NOT NULL DEFAULT true,
    created_at              timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT reports_slug_format_chk CHECK (slug ~ '^[A-Za-z0-9_-]{10,32}$'),
    CONSTRAINT reports_currency_chk CHECK (currency = 'USD'),
    CONSTRAINT reports_savings_consistent_chk CHECK (
        annual_savings_usd = round((current_monthly_usd - optimized_monthly_usd) * 12, 4)
        OR annual_savings_usd >= 0
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS reports_slug_uidx ON reports (slug);
CREATE INDEX IF NOT EXISTS reports_created_at_idx ON reports (created_at DESC);

COMMENT ON TABLE reports IS 'Public-safe deterministic report snapshots. No PII. Accessible by unguessable slug.';
COMMENT ON COLUMN reports.slug IS 'Public share identifier (nanoid/crypto-random, 10-32 URL-safe chars).';
COMMENT ON COLUMN reports.lever_breakdown_json IS 'Engine output: totals, leverTotals, topModelComparisons, pricingVersion, warnings. No PII.';

-- ---------------------------------------------------------------------------
-- workload_lines: per-line inputs + results (NO PII)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS workload_lines (
    id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id            uuid NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    label                text NULL,
    provider             text NOT NULL,
    model                text NOT NULL,
    requests_per_month   integer NOT NULL CHECK (requests_per_month >= 0),
    avg_input_tokens     integer NOT NULL CHECK (avg_input_tokens >= 0),
    avg_output_tokens    integer NOT NULL CHECK (avg_output_tokens >= 0),
    task_type            text NOT NULL DEFAULT 'chat',
    quality_tier         text NOT NULL DEFAULT 'balanced',
    repeated_prefix_pct  numeric(5,2) NOT NULL DEFAULT 0 CHECK (repeated_prefix_pct >= 0 AND repeated_prefix_pct <= 100),
    batchable_pct        numeric(5,2) NOT NULL DEFAULT 0 CHECK (batchable_pct >= 0 AND batchable_pct <= 100),
    inferred_fields_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    recommended_model    text NULL,
    savings_usd          numeric(12,4) NOT NULL DEFAULT 0 CHECK (savings_usd >= 0),
    created_at           timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT workload_lines_provider_chk CHECK (
        provider IN ('openai', 'anthropic', 'google', 'mistral', 'deepseek', 'hosted_open_weight')
    ),
    CONSTRAINT workload_lines_quality_tier_chk CHECK (
        quality_tier IN ('high', 'balanced', 'cost_sensitive')
    ),
    CONSTRAINT workload_lines_label_len_chk CHECK (label IS NULL OR char_length(label) <= 80)
);

CREATE INDEX IF NOT EXISTS workload_lines_report_id_idx ON workload_lines (report_id);

COMMENT ON TABLE workload_lines IS 'Per-line workload inputs and computed savings. Public-safe when label sanitized/dropped.';
COMMENT ON COLUMN workload_lines.inferred_fields_json IS 'Array of field names inferred by AI, e.g. ["avgInputTokens","batchable_pct"].';

-- ---------------------------------------------------------------------------
-- leads: private PII, never exposed by public report endpoints
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS leads (
    id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id          uuid NOT NULL REFERENCES reports(id) ON DELETE RESTRICT,
    email              citext NOT NULL,
    company_name       text NULL,
    role               text NULL,
    spend_band         text NULL,
    email_sent_at      timestamptz NULL,
    wants_price_alerts boolean NOT NULL DEFAULT false,
    created_at         timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT leads_email_len_chk CHECK (char_length(email::text) <= 254),
    CONSTRAINT leads_company_name_len_chk CHECK (company_name IS NULL OR char_length(company_name) <= 120),
    CONSTRAINT leads_role_len_chk CHECK (role IS NULL OR char_length(role) <= 120),
    CONSTRAINT leads_spend_band_chk CHECK (
        spend_band IS NULL OR spend_band IN ('under_500', '500_2k', '2k_10k', '10k_plus', 'prefer_not_to_say')
    )
);

CREATE INDEX IF NOT EXISTS leads_report_id_idx ON leads (report_id);
CREATE INDEX IF NOT EXISTS leads_email_idx ON leads (email);
CREATE INDEX IF NOT EXISTS leads_created_at_idx ON leads (created_at DESC);

COMMENT ON TABLE leads IS 'PRIVATE PII. Never joined into public report responses.';

-- ---------------------------------------------------------------------------
-- api_usage_logs: operational audit/rate-limit support (hashed IP only)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS api_usage_logs (
    id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ip_hash            text NOT NULL,
    endpoint           text NOT NULL,
    status_code        smallint NOT NULL CHECK (status_code >= 100 AND status_code <= 599),
    tokens_used        integer NOT NULL DEFAULT 0 CHECK (tokens_used >= 0),
    estimated_cost_usd numeric(10,6) NOT NULL DEFAULT 0 CHECK (estimated_cost_usd >= 0),
    created_at         timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT api_usage_logs_ip_hash_len_chk CHECK (char_length(ip_hash) = 64),
    CONSTRAINT api_usage_logs_endpoint_chk CHECK (
        endpoint IN ('/api/intake', '/api/reports', '/api/leads', '/api/reports/[slug]', '/api/og/[slug]', '/api/health')
    )
);

CREATE INDEX IF NOT EXISTS api_usage_logs_ip_endpoint_created_idx
    ON api_usage_logs (ip_hash, endpoint, created_at DESC);
CREATE INDEX IF NOT EXISTS api_usage_logs_created_at_idx ON api_usage_logs (created_at DESC);

COMMENT ON TABLE api_usage_logs IS 'Hashed-IP request logs for abuse/rate-limit auditing. No raw IP, no PII.';

-- ---------------------------------------------------------------------------
-- daily_llm_spend: atomic UTC-day cap counter for /api/intake
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS daily_llm_spend (
    date             date PRIMARY KEY,
    total_requests   integer NOT NULL DEFAULT 0 CHECK (total_requests >= 0),
    total_cost_usd   numeric(10,6) NOT NULL DEFAULT 0 CHECK (total_cost_usd >= 0),
    cap_usd          numeric(10,2) NOT NULL DEFAULT 5.00 CHECK (cap_usd >= 0),
    updated_at       timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE daily_llm_spend IS 'Authoritative daily LLM spend cap state. UTC date key.';

-- ---------------------------------------------------------------------------
-- Optional helper: atomic pre-call cap reservation (used by /api/intake)
-- Returns the row when reservation succeeds; returns no rows when cap would be exceeded.
-- ---------------------------------------------------------------------------
-- Usage pattern (parameterized):
-- INSERT INTO daily_llm_spend (date, total_requests, total_cost_usd, cap_usd, updated_at)
-- VALUES (CURRENT_DATE AT TIME ZONE 'UTC', 0, 0, 5.00, now())
-- ON CONFLICT (date) DO NOTHING;
--
-- UPDATE daily_llm_spend
-- SET total_requests = total_requests + 1,
--     total_cost_usd = total_cost_usd + $estimated_cost_usd,
--     updated_at = now()
-- WHERE date = (CURRENT_DATE AT TIME ZONE 'UTC')
--   AND (total_cost_usd + $estimated_cost_usd) <= cap_usd
-- RETURNING *;
```

## 4. Indexes & Query Notes

| Index | Purpose |
|---|---|
| `reports_slug_uidx` (unique) | Fast public lookup by `/r/[slug]` and `GET /api/reports/[slug]`; enforces uniqueness. |
| `reports_created_at_idx` | Admin/debug listing by recency (server-only). |
| `workload_lines_report_id_idx` | Fetch report lines by report. |
| `leads_report_id_idx` | Join leads to report (private/admin only). |
| `leads_email_idx` | Dedupe/lookup by email (private). |
| `api_usage_logs_ip_endpoint_created_idx` | Sliding-window rate-limit counts per hashed IP + endpoint. |
| `api_usage_logs_created_at_idx` | Retention cleanup by age. |
| `daily_llm_spend` PK (`date`) | Atomic cap check/update for current UTC day. |

**Public report query rule (allowlisted projection only):**
```sql
-- SAFE: no leads join, no PII columns
SELECT r.slug, r.currency, r.current_monthly_usd, r.optimized_monthly_usd,
       r.annual_savings_usd, r.lever_breakdown_json, r.created_at
FROM reports r
WHERE r.slug = $1 AND r.is_public = true;

SELECT provider, model, requests_per_month, avg_input_tokens, avg_output_tokens,
       task_type, quality_tier, repeated_prefix_pct, batchable_pct,
       inferred_fields_json, recommended_model, savings_usd
FROM workload_lines
WHERE report_id = $1
ORDER BY created_at ASC;
```
Never `SELECT *` for public routes. Never return `leads.email/company_name/role`.

## 5. Retention & Cleanup Policy

| Data | Retention | Cleanup |
|---|---|---|
| `reports` / `workload_lines` | Indefinite for MVP (public share links must keep working) | Manual/admin only; future: TTL for unclaimed reports **[VERIFY]** |
| `leads` (PII) | Minimum needed for lead follow-up; define retention window (suggested 24 months) **[VERIFY legal/product]** | Scheduled delete/anonymize job |
| `api_usage_logs` (hashed IP) | **30 days** default | Daily cron/job: `DELETE FROM api_usage_logs WHERE created_at < now() - interval '30 days';` |
| `daily_llm_spend` | 90 days default | Periodic cleanup; keep recent history for cost audit |

**PII handling notes:**
- Raw IP is never stored; only salted SHA-256 hash (`ip_hash`).
- Raw AI intake text is not stored in DB by default (processed in memory). **[VERIFY]** if product wants opt-in storage.
- Workload `label` is user-provided free text; safest default is to drop/blank it from public share snapshots (or sanitize+truncate) per TRD/PRD.

## 6. Migration / Operational Notes

- Use migrations (Drizzle Kit / Prisma Migrate) — no manual prod drift.
- Run DDL in a transaction where possible.
- Back up DB before schema changes.
- For Supabase, RLS is optional for MVP because all access is server-side via service role; if RLS is enabled, deny anon/authenticated direct access and allow only server role. **[VERIFY]**.
- For Neon, use server-side connection string only (`DATABASE_URL` secret).
