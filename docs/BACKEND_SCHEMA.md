# Backend Schema — Meterline LLM Cost Optimizer

> **Status:** Draft (implementation-ready)  
> **Last updated:** 2026-12-20  
> **Companions:** `docs/PRD.md`, `docs/TRD.md`, `docs/DATABASE_SCHEMA.md`, `docs/UI_UX_DESIGN.md`, `docs/FLOW_STRUCTURE.md`, `docs/AUTH_AND_AUDIT.md`  
> **Runtime:** Next.js App Router Route Handlers (serverless, Node runtime). All secrets server-only.

## 1. API Endpoint Table

| Method | Path | Purpose | Rate limit (default) | Auth | Key status codes |
|---|---|---|---:|---|---|
| `POST` | `/api/intake` | Parse plain-English workload into structured lines via LLM; return inferred-field flags. No DB write. | 10 req / IP / hour | Public (none) | `200`, `400`, `422`, `429`, `500`, `503` |
| `POST` | `/api/reports` | Validate workload, run deterministic cost calculation, persist report + workload lines, return report + public slug. | 20 req / IP / hour | Public (none) | `201`, `400`, `429`, `500` |
| `GET` | `/api/reports/[slug]` | Fetch a public, PII-stripped report snapshot by slug. | 60 req / IP / hour (recommended) | Public (none) | `200`, `404`, `429`, `500` |
| `POST` | `/api/leads` | Capture lead for a report, persist lead, send Resend transactional email. | 5 req / IP / hour | Public (none) | `201`, `400`, `404`, `429`, `500` |
| `GET` | `/api/og/[slug]` | Render dynamic 1200×630 Open Graph PNG for a public report. | 60 req / IP / hour (recommended) | Public (none) | `200`, `404`, `429`, `500` |
| `GET` | `/api/health` | Readiness/liveness + DB connectivity check. | none (or 60/min) | Public (none) | `200`, `503` |

**Notes:**
- `/api/intake` is the only LLM-calling endpoint and is subject to the hard **$5/day** cap.
- `/api/reports` performs deterministic math only (no LLM). It persists the snapshot and returns the public slug (canonical share-creation endpoint; no separate `/api/share`).
- All mutating endpoints validate `Content-Type: application/json`, enforce body size limits, and use strict Zod parsing.

## 2. Shared Conventions

### 2.1 Standard error contract

All non-2xx responses use this JSON shape:

```ts
export type ApiErrorCode =
  | "INVALID_INPUT"
  | "AI_SCHEMA_INVALID"
  | "RATE_LIMITED"
  | "AI_DAILY_CAP_REACHED"
  | "AI_UNAVAILABLE"
  | "AI_TIMEOUT"
  | "NOT_FOUND"
  | "INTERNAL_ERROR";

export interface ApiErrorResponse {
  ok: false;
  error: {
    code: ApiErrorCode;
    message: string;      // safe, user-displayable
    retryAfterSec?: number; // present for 429
    details?: Array<{ path: string; message: string }>; // validation only, no secrets
  };
}
```

**Status mapping:**

| Status | Code(s) | When |
|---:|---|---|
| `400` | `INVALID_INPUT` | Malformed JSON, Zod failure, over max chars, invalid enum/range. |
| `404` | `NOT_FOUND` | Unknown/hidden slug or report id. |
| `422` | `AI_SCHEMA_INVALID` | LLM returned invalid JSON or output that fails strict schema validation (client must fall back to manual form). |
| `429` | `RATE_LIMITED` | Per-IP rate limit exceeded (`Retry-After` header + `retryAfterSec`). |
| `429` | `AI_DAILY_CAP_REACHED` | Daily LLM spend cap reached; do not call LLM (`retryAfterSec` until next UTC day or omitted). |
| `500` | `INTERNAL_ERROR` | Unexpected server/DB error. No internal details leaked. |
| `503` | `AI_UNAVAILABLE` / `AI_TIMEOUT` | AI provider missing/disabled or timed out; manual fallback. |

### 2.2 Shared Zod primitives

```ts
import { z } from "zod";

export const ProviderSchema = z.enum([
  "openai", "anthropic", "google", "mistral", "deepseek", "hosted_open_weight"
]);
export const ModelTierSchema = z.enum(["flagship", "mid", "small"]);
export const LatencyToleranceSchema = z.enum(["low", "medium", "high"]);
export const QualityTierSchema = z.enum(["high", "balanced", "cost_sensitive"]);
export const TaskTypeSchema = z.enum([
  "chat_support", "rag_knowledge", "summarization", "extraction_classification", "coding_agent", "other"
]);
export const SpendBandSchema = z.enum(["under_500", "500_2k", "2k_10k", "10k_plus", "prefer_not_to_say"]);

export const SlugSchema = z.string().regex(/^[A-Za-z0-9_-]{10,32}$/);
export const NonEmptyBoundedString = (max: number) => z.string().trim().min(1).max(max);

export const WorkloadLineInputSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().max(80).optional(),
  provider: ProviderSchema,
  modelId: z.string().min(1).max(120),
  monthlyRequests: z.number().int().min(0).max(1_000_000_000),
  avgInputTokens: z.number().int().min(0).max(2_000_000),
  avgOutputTokens: z.number().int().min(0).max(2_000_000),
  cachedInputPercent: z.number().min(0).max(100),
  latencyTolerance: LatencyToleranceSchema,
  batchEligiblePercent: z.number().min(0).max(100),
  taskType: TaskTypeSchema.default("chat_support"),
  qualityTier: QualityTierSchema.default("balanced"),
  routing: z.object({
    enabled: z.boolean(),
    cheapModelId: z.string().min(1).max(120).optional(),
    cheapPercent: z.number().min(0).max(100).optional(),
  }).optional(),
}).strict();

export type WorkloadLineInput = z.infer<typeof WorkloadLineInputSchema>;
```

## 3. Endpoint Contracts

### 3.1 `POST /api/intake` — Plain-English LLM intake

**Purpose:** Convert plain-English text into structured workload lines. Server-side LLM call; strict validation; no persistence of raw text.

**Request (Zod):**
```ts
export const IntakeRequestSchema = z.object({
  text: z.string().trim().min(10).max(4000),
  locale: z.enum(["en"]).default("en"),
  pricingVersion: z.string().max(32).optional(),
}).strict();
```

**Success 200 (Zod):**
```ts
export const InferredFieldsSchema = z.record(
  z.string().min(1).max(64),                // lineId
  z.array(z.enum([
    "label","provider","modelId","monthlyRequests","avgInputTokens","avgOutputTokens",
    "cachedInputPercent","latencyTolerance","batchEligiblePercent","taskType","qualityTier","routing"
  ])).max(20)
);

export const IntakeResponseSchema = z.object({
  ok: z.literal(true),
  workloadLines: z.array(WorkloadLineInputSchema).min(1).max(20),
  inferredFields: InferredFieldsSchema, // REQUIRED: per-line inferred field names
  warnings: z.array(z.string().max(200)).max(20),
  meta: z.object({
    model: z.string().max(120),
    pricingVersion: z.string().max(32),
    requestId: z.string().max(64),
  }).strict(),
}).strict();
```

**Errors:** `400 INVALID_INPUT` (bad body/>4000 chars), `422 AI_SCHEMA_INVALID` (bad LLM JSON/schema), `429 RATE_LIMITED`, `429 AI_DAILY_CAP_REACHED` (exact message per TRD §4.3), `503 AI_UNAVAILABLE`/`AI_TIMEOUT`, `500 INTERNAL_ERROR`.

**Behavioral rules:**
- Hard max 4,000 chars. 10s LLM timeout. 0 retries except one transient provider-429 retry within budget.
- Pre-call atomic cap check against `daily_llm_spend` (UTC date); no LLM call when cap reached.
- Raw intake text is not stored; only usage metadata/cost is logged (hashed IP).
- UI must fall back to manual form on any non-200.

### 3.2 `POST /api/reports` — Deterministic calculation + save

**Purpose:** Accept reviewed workload lines, run deterministic engine server-side (authoritative), persist report snapshot + lines, return slug.

**Request (Zod):**
```ts
export const CreateReportRequestSchema = z.object({
  workloadLines: z.array(WorkloadLineInputSchema).min(1).max(20),
  pricingVersion: z.string().max(32).optional(),
  clientCalculatedAt: z.string().datetime().optional(), // informational only
}).strict();
```

**Success 201:**
```ts
export const LeverSavingSchema = z.object({
  lever: z.enum(["model_downgrade","routing_split","prompt_caching","batch_pricing","meterline_committed_discount"]),
  monthlySavingsUsd: z.number().min(0),
  annualSavingsUsd: z.number().min(0),
  applied: z.boolean(),
  reason: z.string().max(300),
  details: z.record(z.union([z.number(), z.string(), z.boolean(), z.null()])).optional(),
}).strict();

export const ReportSnapshotSchema = z.object({
  slug: SlugSchema,
  currency: z.literal("USD"),
  currentMonthlyUsd: z.number().min(0),
  optimizedMonthlyUsd: z.number().min(0),
  monthlySavingsUsd: z.number().min(0),
  annualSavingsUsd: z.number().min(0),
  savingsPercent: z.number().min(0).max(100),
  pricingVersion: z.string(),
  calculatedAt: z.string().datetime(),
  leverBreakdown: z.object({
    leverTotals: z.array(LeverSavingSchema),
    lines: z.array(z.object({
      lineId: z.string(),
      baselineMonthlyUsd: z.number().min(0),
      optimizedMonthlyUsd: z.number().min(0),
      monthlySavingsUsd: z.number().min(0),
      recommendedModelId: z.string().nullable(),
      levers: z.array(LeverSavingSchema),
      warnings: z.array(z.string().max(200)),
    }).strict()),
    topModelComparisons: z.array(z.object({
      modelId: z.string(), provider: ProviderSchema, tier: ModelTierSchema,
      estimatedMonthlyUsd: z.number().min(0), isCurrent: z.boolean(), isRecommended: z.boolean(), note: z.string().max(240)
    }).strict()).max(3),
    globalWarnings: z.array(z.string().max(200)),
  }).strict(),
  isPublic: z.literal(true),
}).strict();

export const CreateReportResponseSchema = z.object({
  ok: z.literal(true),
  report: ReportSnapshotSchema,
}).strict();
```

**Errors:** `400 INVALID_INPUT`, `429 RATE_LIMITED`, `500 INTERNAL_ERROR`.

**Behavioral rules:**
- Re-run deterministic engine server-side from validated inputs + server pricing config; do not trust client totals.
- Generate slug with `nanoid`/crypto-random (>= 16 chars URL-safe).
- Persist `reports` + `workload_lines` in a transaction.
- Public snapshot stored excludes PII and (by default) drops free-text labels from public projection.

### 3.3 `GET /api/reports/[slug]` — Public report fetch

**Purpose:** Return a PII-stripped report snapshot for `/r/[slug]`.

**Request:** path param `slug` validated by `SlugSchema`.

**Success 200:**
```ts
export const PublicReportResponseSchema = z.object({
  ok: z.literal(true),
  report: ReportSnapshotSchema, // allowlisted fields only; no email/company/role/ip/rawText
}).strict();
```

**Errors:** `400 INVALID_INPUT` (bad slug), `404 NOT_FOUND` (missing/not public), `429 RATE_LIMITED`, `500 INTERNAL_ERROR`.

**Behavioral rules:**
- Explicit allowlisted select; never `SELECT *`; never join `leads`.
- Response is cacheable at CDN with short TTL (`s-maxage=60`, `stale-while-revalidate=300`) since payload contains no PII.

### 3.4 `POST /api/leads` — Lead capture + transactional email

**Purpose:** Save lead against a report and send report email via Resend.

**Request (Zod):**
```ts
export const LeadCaptureRequestSchema = z.object({
  reportSlug: SlugSchema,
  email: z.string().trim().toLowerCase().email().max(254),
  companyName: z.string().trim().max(120).optional().or(z.literal("")),
  role: z.string().trim().max(120).optional().or(z.literal("")),
  spendBand: SpendBandSchema.optional(),
  wantsPriceAlerts: z.boolean().default(false),
  website: z.string().max(0).optional(), // honeypot; must be empty
  submittedAtMs: z.number().int().optional(), // bot-timing check (client timestamp)
}).strict();
```

**Success 201:**
```ts
export const LeadCaptureResponseSchema = z.object({
  ok: z.literal(true),
  leadId: z.string().uuid(),
  reportSlug: SlugSchema,
  emailSent: z.boolean(),
  shareUrl: z.string().url(),
}).strict();
```

**Errors:** `400 INVALID_INPUT` (bad email/fields/honeypot present treated as invalid or silently dropped per implementation), `404 NOT_FOUND` (unknown slug), `429 RATE_LIMITED`, `500 INTERNAL_ERROR`.

**Behavioral rules:**
- Validate slug exists and `is_public=true`.
- Persist lead first (transactionally safe). Then attempt Resend send.
- If Resend fails, keep lead row, set `email_sent_at = null`, log error, return `201` with `emailSent:false` (graceful degradation; do not block save/share).
- Never expose lead PII in response beyond the email being sent to the same requester context (response uses leadId/slug only).

### 3.5 `GET /api/og/[slug]` — Dynamic Open Graph PNG

**Purpose:** Render 1200×630 OG image for social unfurl.

**Request:** path param `slug` (`SlugSchema`).

**Success 200:** `image/png` (or Next.js OG image response). Cache-Control: `public, s-maxage=3600, stale-while-revalidate=86400`.

**Errors:** `404 NOT_FOUND` for unknown slug; `500 INTERNAL_ERROR`.

**Behavioral rules:**
- Render only public snapshot fields (headline savings, current/optimized monthly, brand). No PII.
- Use `@vercel/og`/Next ImageResponse or static template. **[VERIFY]**.

### 3.6 `GET /api/health` — Readiness/DB connectivity

**Purpose:** Deployment/readiness check.

**Success 200:**
```ts
export const HealthResponseSchema = z.object({
  ok: z.literal(true),
  status: z.literal("healthy"),
  db: z.literal("connected"),
  time: z.string().datetime(),
}).strict();
```

**Failure 503:**
```json
{ "ok": false, "error": { "code": "INTERNAL_ERROR", "message": "Service unavailable" } }
```

**Behavioral rules:** performs lightweight `SELECT 1`; no secrets/infra details in body.

## 4. Standard Error Contract (Examples)

```json
// 400
{ "ok": false, "error": { "code": "INVALID_INPUT", "message": "Invalid request.", "details": [{"path":"text","message":"Must be 4000 characters or fewer"}] } }

// 422 (AI schema failure -> manual fallback)
{ "ok": false, "error": { "code": "AI_SCHEMA_INVALID", "message": "We couldn't parse that automatically. Please use the manual form." } }

// 429 (rate limit)
{ "ok": false, "error": { "code": "RATE_LIMITED", "message": "Too many requests. Please try again later.", "retryAfterSec": 120 } }

// 429 (daily cap)
{ "ok": false, "error": { "code": "AI_DAILY_CAP_REACHED", "message": "AI intake is temporarily unavailable because today's usage limit was reached. You can still enter your workload manually." } }
```

## 5. Transactional Email Contract

**Trigger:** successful `POST /api/leads` DB insert (report exists, lead saved).

**Provider:** Resend (server-side only, `RESEND_API_KEY`).

**Payload (conceptual):**
```ts
{
  from: "Meterline <reports@mailer-domain[VERIFY]>",
  to: [lead.email],
  subject: "Your LLM cost savings report",
  html/text: includes
    - headline monthly/annual savings
    - current vs optimized monthly
    - top levers summary
    - public report link
    - pricing-version/date disclaimer
}
```

**Public report link format:** `${APP_BASE_URL}/r/${slug}` (e.g., `https://<domain>/r/AbC123xyz...`).

**Graceful failure handling:**
- Send after DB commit (or with compensating status update).
- On Resend error/timeout: log structured error (`lead_id`, `slug`, provider error code; no email content/PII beyond necessary internal log policy), keep `email_sent_at = null`, return success response with `emailSent:false`.
- Client UI: “Report saved. We couldn’t send the email right now — copy your link.”
- Optional retry job is post-MVP; MVP may attempt one in-request retry max (only if idempotent and within timeout). **[VERIFY]**.

## 6. Security & Validation Notes (Backend)

- Strict Zod parsing on every boundary; unknown fields rejected (`.strict()`).
- Enforce max body size and per-field max lengths.
- No raw intake text persisted; no PII in logs.
- IP extracted from trusted proxy headers; hashed with salted SHA-256 before storage.
- Per-IP rate limits: intake 10/hr, leads 5/hr, reports/share 20/hr, public reads 60/hr (defaults; env-configurable).
- `$5/day` cap: atomic UTC-day counter (`daily_llm_spend`) checked before LLM call; reconciled after.
- Parameterized SQL / ORM only; no string-built queries.
- CORS same-origin by default for app endpoints.
- `GET /api/reports/[slug]` and `/r/[slug]` expose allowlisted public snapshot only.
