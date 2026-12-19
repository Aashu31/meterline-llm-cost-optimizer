# Flow & Structure â€” Meterline LLM Cost Optimizer

> **Status:** Draft (implementation-ready)  
> **Last updated:** 2026-12-20  
> **Companions:** `docs/PRD.md`, `docs/TRD.md`, `docs/UI_UX_DESIGN.md`  
> **Scope:** MVP flows only. Bonus/Post-MVP (live spot-check, CSV import, price alerts, embeddable widget) excluded.

## 1. End-to-End User Journey

```mermaid
flowchart TD
    A([Cold arrival<br/>tweet / HN / newsletter]) --> B[/Landing page /<br/>No login, no modal/]
    B --> C{Choose intake path}

    C -->|AI path| D[Paste plain-English workload<br/>+ example chips]
    C -->|Manual path| E[Add/edit workload lines<br/>provider, model, volume, tokens,<br/>prefix %, batch %, quality]

    D --> F[POST /api/intake]
    F --> G{AI intake result}
    G -->|Valid structured output| H[Review inferred fields<br/>badges + highlights]
    G -->|Timeout / invalid JSON / cap /<br/>rate limit / unavailable| I[Non-blocking fallback banner<br/>text preserved]
    I --> E

    H --> J[User edits/confirms fields]
    E --> J
    J --> K[Click "Calculate savings"<br/>explicit trigger]
    K --> L[Deterministic cost engine<br/>client-side shared lib]
    L --> M[Results section<br/>KPIs + lever chart + per-line<br/>+ top-3 comparison]

    M --> N{Savings band}
    N -->|> $1,000/mo| O[High-savings Meterline CTA<br/>+ email report capture]
    N -->|$50â€“$1,000/mo| P[Soft capture<br/>"Email me this report"]
    N -->|< $50/mo| Q[Honest "Already efficient"<br/>no sales CTA; optional report copy]

    O --> R{User action}
    P --> R
    Q --> R

    R -->|Submit email| S[POST /api/leads<br/>rate limit + validate + persist]
    S --> T[Send report via Resend<br/>failure does not block save]
    T --> U[Show share link + success]
    R -->|Share only| V[POST /api/reports<br/>PII-stripped snapshot + slug]
    S --> V
    V --> W[/Public URL /r/slug/]
    W --> X[Dynamic OG/Twitter card<br/>savings headline, no PII]
```

## 2. Plain-English AI Intake & Fallback Flow

```mermaid
flowchart TD
    A([User submits description]) --> B{Client-side checks}
    B -->|Empty| B1[Inline error: add description]
    B -->|> 4,000 chars| B2[Inline error: shorten text<br/>counter red; submit disabled]
    B -->|Valid length| C[POST /api/intake<br/>{ text, locale?, pricingVersion? }]

    C --> D{Server guards}
    D -->|Bad body / over 4,000 chars| D1[400 INVALID_INPUT]
    D -->|Rate limit exceeded| D2[429 RATE_LIMITED<br/>Retry-After]
    D -->|Daily LLM spend cap reached<br/>estimated_spend >= $5| D3[429 AI_DAILY_CAP_REACHED<br/>exact cap message]
    D -->|AI disabled / missing key| D4[503 AI_UNAVAILABLE]
    D -->|Allowed| E[Estimate cost + reserve/check cap<br/>atomic UTC-day counter]

    E --> F[Call LLM<br/>structured-output prompt<br/>10s timeout, 1,200 max output tokens]
    F --> G{LLM outcome}

    G -->|Timeout / abort| G1[503/422 AI_TIMEOUT]
    G -->|Provider 429/5xx transient| G2{Retry allowed?<br/>1 retry, within budget}
    G2 -->|Yes| F
    G2 -->|No| G3[503 AI_UNAVAILABLE]
    G -->|Success response| H[Extract JSON safely<br/>no eval]

    H --> I{JSON parse OK?}
    I -->|No| I1[422 AI_INVALID_OUTPUT]
    I -->|Yes| J[Zod schema validation<br/>strict types/enums/ranges]

    J --> K{Schema + business rules OK?}
    K -->|Unknown model/provider<br/>out-of-range / invalid shape| K1[422 AI_INVALID_OUTPUT]
    K -->|Valid| L[Normalize + attach inferredFields<br/>cross-check defaults]
    L --> M[Post-call token reconciliation<br/>update daily spend counter]
    M --> N[200 OK<br/>workloadLines + inferredFields + warnings]

    D1 --> Z[UI fallback handler]
    D2 --> Z
    D3 --> Z
    D4 --> Z
    G1 --> Z
    G3 --> Z
    I1 --> Z
    K1 --> Z

    N --> Y[Populate editable form<br/>show Inferred badges<br/>require explicit Calculate]
    Z --> ZA[Show non-blocking banner<br/>preserve user text<br/>keep/focus manual form<br/>no retry loop for cap]
    ZA --> ZB([Manual form remains fully usable])
```

## 3. Cost Engine Lever Pipeline

```mermaid
flowchart LR
    A[WorkloadLineInput<br/>+ PricingEntry] --> B[Validate input<br/>Zod + business rules]
    B --> C[Compute BASELINE<br/>original model<br/>standard input/output rates<br/>no levers]

    C --> D[1. Model downgrade]
    D --> D1{latency/quality allows<br/>cheaper viable tier?}
    D1 -->|Yes| D2[Set target model = cheaper tier]
    D1 -->|No| D3[Keep original target<br/>lever not applied]
    D2 --> E
    D3 --> E

    E[2. Routing split] --> E1{Routing enabled/eligible?}
    E1 -->|Yes| E2[Split requests:<br/>cheapPercent -> cheap model<br/>remainder -> primary target<br/>sum = 100%]
    E1 -->|No| E3[100% to primary target]
    E2 --> F
    E3 --> F

    F[3. Prompt caching<br/>per segment] --> F1[For each segment:<br/>cached = inputTokens * cachedInputPercent<br/>uncached = remainder]
    F1 --> F2{cached rate available?}
    F2 -->|Yes| F3[Price cached tokens at cached rate<br/>uncached at standard input rate]
    F2 -->|No| F4[Price all input at standard rate<br/>lever not applied + warning]
    F3 --> G
    F4 --> G

    G[4. Batch pricing<br/>per segment] --> G1[Split requests:<br/>batchEligible% vs standard%]
    G1 --> G2{batch rates available?}
    G2 -->|Yes| G3[Batch requests at batch rates<br/>standard at standard rates]
    G2 -->|No| G4[All at standard rates<br/>lever not applied + warning]
    G3 --> H
    G4 --> H

    H[5. Meterline committed discount] --> H1[Apply 20% once to<br/>post-1..4 optimized subtotal]
    H1 --> I[Optimized total]

    I --> J[Reconcile deltas]
    J --> K[sum(lever deltas) == baseline - optimized<br/>Â± $0.01]
    K --> L[EngineOutput<br/>totals + line results + leverTotals<br/>+ comparisons + warnings]
```

**Non-double-counting rules (enforced by flow):**
- Baseline is computed once and never mutated.
- Lever deltas are sequential: `delta_n = cost_after_(n-1) - cost_after_n`; summing deltas equals total savings.
- Routing splits request volume (no request in two segments).
- Caching splits input-token cost within a segment; batch splits request volume within a segment; both operate on the running total in fixed order.
- Meterline 20% is a single final multiplier on optimized subtotal only (never on baseline, never per-lever).

## 4. Lead Capture, DB Storage & Public Share Flow

```mermaid
flowchart TD
    A([User sees results]) --> B{Action}
    B -->|Email me this report| C[Open capture form/modal]
    B -->|Copy/share link| D[POST /api/share]

    C --> E[Submit email + optional company/role/spend band<br/>+ honeypot + timing]
    E --> F{Server validation}
    F -->|Invalid input| F1[400 validation error]
    F -->|Rate limited| F2[429 RATE_LIMITED]
    F -->|Honeypot/bot signal| F3[202/400 silent-safe reject]
    F -->|Valid| G[Compute/accept deterministic snapshot<br/>server-side revalidation]

    G --> H[Write DB: lead + report snapshot]
    H --> I{DB write ok?}
    I -->|No| I1[500 error<br/>no share created]
    I -->|Yes| J[Create/return slug /r/slug]

    J --> K[Send transactional email via Resend<br/>report summary + share link]
    K --> L{Email sent?}
    L -->|Yes| M[200 ok + shareUrl + emailed=true]
    L -->|No| N[200 ok + shareUrl + emailed=false<br/>log retriable failure; do not block]

    D --> O{Server validation/rate limit}
    O -->|Invalid/rate-limited| O1[400/429]
    O -->|Valid| P[Build PublicShareSnapshot<br/>allowlist projection]
    P --> Q[Strip PII<br/>no email, no IP, no raw intake text,<br/>no free-text labels by default]
    Q --> R[Validate with PublicShareSnapshotSchema]
    R --> S[Persist snapshot + slug]
    S --> T[Return shareUrl]

    M --> U[UI: success + copy link]
    N --> U
    T --> U
    U --> V[/User opens /r/slug/]
    V --> W[Server fetches snapshot by slug<br/>allowlisted fields only]
    W --> X[Render read-only results page<br/>noindex,nofollow]
    X --> Y[OG/Twitter metadata + dynamic image route<br/>headline savings only, no PII]
```

## 5. Website Sitemap / Route Map

```mermaid
flowchart TB
    subgraph Public[Public App Routes - Next.js App Router]
      HOME[/ /<br/>Landing + Intake + Results/]
      SHARE[/ /r/[slug]<br/>Public share report - PII stripped/]
      OG[/ /r/[slug]/opengraph-image<br/>Dynamic OG image 1200x630/]
      NOTFOUND[/ not-found<br/>Friendly 404/]
    end

    subgraph API[API Route Handlers - server-only]
      INTAKE[/ POST /api/intake<br/>AI parse -> Zod validate -> inferred fields/]
      LEADS[/ POST /api/leads<br/>Capture lead + persist + send email/]
      REPORTSAPI[/ POST /api/reports<br/>Calculate + persist snapshot + slug/]
      HEALTH[/ GET /api/health<br/>optional basic healthcheck/]
    end

    subgraph LIB[Internal Shared Modules - not routes]
      ENGINE[src/lib/engine/*<br/>types + pricing + calculate]
      INTAKELIB[src/lib/intake/*<br/>schema + parse]
      DB[src/lib/db/*<br/>client + schema + queries]
      EMAIL[src/lib/email/*<br/>Resend sender + templates]
      RATE[src/lib/rate-limit/*<br/>IP limits + daily LLM cap]
      SHARELIB[src/lib/share/*<br/>snapshot schema + PII strip]
    end

    HOME --> INTAKE
    HOME --> LEADS
    HOME --> REPORTSAPI
    SHARE --> SHARELIB
    LEADS --> DB
    LEADS --> EMAIL
    LEADS --> SHARELIB
    REPORTSAPI --> DB
    REPORTSAPI --> SHARELIB
    INTAKE --> INTAKELIB
    INTAKE --> RATE
    INTAKE --> ENGINE
    LEADS --> RATE
    REPORTSAPI --> RATE
    HOME --> ENGINE
    OG --> SHARELIB
```

### 5.1 Route/action inventory (MVP)

| Route / Endpoint | Method | Purpose | Auth | Notes |
|---|---|---|---|---|
| `/` | GET | Landing + intake + results | None | No-login cold arrival |
| `/r/[slug]` | GET | Public share report | None | PII-stripped snapshot; `noindex` |
| `/r/[slug]/opengraph-image` | GET | Dynamic OG image | None | 1200Ã—630; no PII |
| `/api/intake` | POST | Plain-English â†’ structured workload | None (rate-limited) | 10s timeout, 4k chars, $5/day cap |
| `/api/leads` | POST | Capture lead, persist, email report | None (rate-limited) | Honeypot + validation |
| `/api/reports` (share creation) | POST | Create/persist deterministic report snapshot + slug | None (rate-limited) | Allowlisted payload only; canonical share endpoint |
| `/api/health` | GET | Health check (optional) | None | Optional, non-sensitive |

**Out of scope routes (not built in MVP):** auth/login, dashboard, CSV import, alert subscriptions, widget embed, admin UI.

