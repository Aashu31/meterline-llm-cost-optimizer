-- Meterline LLM Cost Optimizer — PostgreSQL Schema
-- Parameterized queries only. Public report endpoints must never join `leads`.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- reports: public shareable deterministic snapshots (ZERO PII)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reports (
    id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug                  text NOT NULL,
    currency              char(3) NOT NULL DEFAULT 'USD',
    current_monthly_usd   numeric(12,4) NOT NULL CHECK (current_monthly_usd >= 0),
    optimized_monthly_usd numeric(12,4) NOT NULL CHECK (optimized_monthly_usd >= 0),
    annual_savings_usd    numeric(12,4) NOT NULL CHECK (annual_savings_usd >= 0),
    lever_breakdown_json  jsonb NOT NULL DEFAULT '{}'::jsonb,
    is_public             boolean NOT NULL DEFAULT true,
    created_at            timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT reports_slug_format_chk CHECK (slug ~ '^[A-Za-z0-9_-]{8,32}$'),
    CONSTRAINT reports_currency_chk CHECK (currency = 'USD')
);

CREATE UNIQUE INDEX IF NOT EXISTS reports_slug_uidx ON reports (slug);
CREATE INDEX IF NOT EXISTS reports_created_at_idx ON reports (created_at DESC);

-- ---------------------------------------------------------------------------
-- workload_lines: per-line inputs & deterministic results (ZERO PII)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS workload_lines (
    id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id            uuid NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    label                text NULL,
    provider             text NOT NULL,
    model_id             text NOT NULL,
    requests_per_month   integer NOT NULL CHECK (requests_per_month >= 0),
    avg_input_tokens     integer NOT NULL CHECK (avg_input_tokens >= 0),
    avg_output_tokens    integer NOT NULL CHECK (avg_output_tokens >= 0),
    task_type            text NOT NULL,
    quality_requirement  text NOT NULL,
    repeated_prefix_pct  numeric(5,2) NOT NULL DEFAULT 0 CHECK (repeated_prefix_pct >= 0 AND repeated_prefix_pct <= 100),
    batchable_pct        numeric(5,2) NOT NULL DEFAULT 0 CHECK (batchable_pct >= 0 AND batchable_pct <= 100),
    inferred_fields_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    recommended_model_id text NOT NULL,
    monthly_savings_usd  numeric(12,4) NOT NULL DEFAULT 0 CHECK (monthly_savings_usd >= 0),
    created_at           timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT workload_lines_provider_chk CHECK (
        provider IN ('openai', 'anthropic', 'google', 'mistral', 'deepseek', 'hosted_open_weight')
    ),
    CONSTRAINT workload_lines_quality_chk CHECK (
        quality_requirement IN ('must_stay_frontier', 'good_enough', 'cheapest_that_works')
    ),
    CONSTRAINT workload_lines_label_len_chk CHECK (label IS NULL OR char_length(label) <= 80)
);

CREATE INDEX IF NOT EXISTS workload_lines_report_id_idx ON workload_lines (report_id);

-- ---------------------------------------------------------------------------
-- leads: private PII ONLY — never returned by public report/OG endpoints
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS leads (
    id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id          uuid NOT NULL REFERENCES reports(id) ON DELETE RESTRICT,
    email              text NOT NULL,
    company_name       text NULL,
    role               text NULL,
    spend_band         text NULL,
    wants_price_alerts boolean NOT NULL DEFAULT false,
    email_sent_at      timestamptz NULL,
    created_at         timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT leads_email_len_chk CHECK (char_length(email) <= 254),
    CONSTRAINT leads_company_name_len_chk CHECK (company_name IS NULL OR char_length(company_name) <= 120),
    CONSTRAINT leads_role_len_chk CHECK (role IS NULL OR char_length(role) <= 120),
    CONSTRAINT leads_spend_band_chk CHECK (
        spend_band IS NULL OR spend_band IN ('under_500', '500_2k', '2k_10k', '10k_plus', 'prefer_not_to_say')
    )
);

CREATE INDEX IF NOT EXISTS leads_report_id_idx ON leads (report_id);
CREATE INDEX IF NOT EXISTS leads_email_idx ON leads (email);

-- ---------------------------------------------------------------------------
-- api_usage_logs: operational rate-limit & abuse log (hashed IP only)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS api_usage_logs (
    id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ip_hash            text NOT NULL,
    endpoint           text NOT NULL,
    status_code        smallint NOT NULL CHECK (status_code >= 100 AND status_code <= 599),
    tokens_used        integer NOT NULL DEFAULT 0 CHECK (tokens_used >= 0),
    estimated_cost_usd numeric(10,6) NOT NULL DEFAULT 0 CHECK (estimated_cost_usd >= 0),
    created_at         timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT api_usage_logs_ip_hash_len_chk CHECK (char_length(ip_hash) = 64)
);

CREATE INDEX IF NOT EXISTS api_usage_logs_ip_created_idx
    ON api_usage_logs (ip_hash, created_at DESC);

-- ---------------------------------------------------------------------------
-- daily_llm_spend: authoritative UTC-day spend cap counter
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS daily_llm_spend (
    date           date PRIMARY KEY,
    total_requests integer NOT NULL DEFAULT 0 CHECK (total_requests >= 0),
    total_cost_usd numeric(10,6) NOT NULL DEFAULT 0 CHECK (total_cost_usd >= 0),
    cap_usd        numeric(10,2) NOT NULL DEFAULT 5.00 CHECK (cap_usd >= 0),
    updated_at     timestamptz NOT NULL DEFAULT now()
);
