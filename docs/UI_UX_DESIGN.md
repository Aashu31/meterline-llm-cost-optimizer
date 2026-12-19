# UI/UX Design Specification — Meterline LLM Cost Optimizer

> **Status:** Draft (implementation-ready)  
> **Last updated:** 2026-12-20  
> **Companions:** `docs/PRD.md`, `docs/TRD.md`  
> **Scope:** MVP only. Bonus/Post-MVP items are labeled and excluded from MVP build.

## 1. Design Direction & Aesthetic Principles

### 1.1 Direction
- **Aesthetic:** clean, minimal, “screenshot-worthy Product Hunt” — confident numbers, generous whitespace, crisp typography, restrained color. No generic AI-dashboard clutter (no neon gradients, no faux 3D, no dense widget grids).
- **Tone:** technical, calm, trustworthy. The UI should feel like a calculator built by engineers, not a marketing funnel.
- **Value-first:** the estimate is visible before any capture. No login, no blocking modal, no gated results.
- **Honesty:** show assumptions, inferred fields, and pricing version. Never exaggerate savings.

### 1.2 Brand / naming
- **Product name (placeholder):** `Meterline LLM Cost Optimizer`. Wordmark: `Meterline` (primary) + `LLM Cost Optimizer` (secondary label). Finalize in branding pass.
- **Logo:** simple wordmark + meter/tick mark icon (SVG). No raster logo dependency for LCP.

### 1.3 Typography
Use a modern, legible sans with strong numeric rendering; load with `next/font` (self-hosted) to avoid layout shift.

| Role | Spec | Usage |
|---|---|---|
| Display / hero | 40–56px / 1.05 / 600–700, tracking -0.02em | Landing headline, hero savings number |
| H1 | 32–40px / 1.1 / 650 | Page section titles |
| H2 | 22–28px / 1.2 / 600 | Card/section headers |
| H3 / label-strong | 16–18px / 1.3 / 600 | Field group labels, table headers |
| Body | 15–16px / 1.6 / 400 | Copy, helper text |
| Small / meta | 12–13px / 1.5 / 450 | Captions, badges, footnotes, pricing version |
| Mono / numeric | Tabular-nums; mono for tokens/rates | KPI values, table numbers, token counts |

**Font stack (suggested, [VERIFY] final pick):** `Geist` or `IBM Plex Sans` for UI + `IBM Plex Mono`/`Geist Mono` for numbers/code-like values. Fallback: `ui-sans-serif, system-ui, -apple-system, sans-serif`.

### 1.4 Spacing grid & layout
- **Base unit:** 4px. Primary rhythm: 8/16/24/32/48/64px.
- **Content max width:** 1120px (app), 720px (narrow forms/copy), 1200×630 (OG image).
- **Radius:** 6px (inputs/buttons), 10px (cards), 14px (modals/drawers), 999px (pills/badges).
- **Border:** 1px solid `--border`; subtle elevation only where needed (modal/dropdown).
- **Shadows:** minimal (`0 1px 2px rgba(0,0,0,.05)` default; `0 8px 24px rgba(0,0,0,.08)` elevated). No heavy drop shadows.
- **Motion:** 120–180ms ease-out for reveals; respect `prefers-reduced-motion` (disable non-essential animation).

### 1.5 Color tokens (focused single theme, light-first; dark-mode ready)

Single focused theme (light) with tokenized values so dark mode can be enabled post-MVP without refactor. MVP ships light theme; dark tokens defined for readiness.

| Token | Light | Dark (ready) | Use |
|---|---:|---:|---|
| `--bg` | `#FAFAF8` | `#0F1115` | Page background (warm off-white, not pure white) |
| `--surface` | `#FFFFFF` | `#171A1F` | Cards, inputs |
| `--surface-muted` | `#F3F4F1` | `#1E2228` | Secondary panels, table header |
| `--text` | `#1A1D1B` | `#F2F3F2` | Primary text |
| `--text-muted` | `#5F6762` | `#A6AEAA` | Secondary text |
| `--border` | `#E3E5E1` | `#2B3036` | Dividers, input borders |
| `--primary` | `#1F6A54` | `#4FB08E` | Primary actions, links, focus (Meterline green) |
| `--primary-ink` | `#FFFFFF` | `#0B1A14` | Text on primary |
| `--accent` | `#DCEFE8` | `#17352B` | Subtle highlight |
| `--success` | `#1E7A4F` | `#57C28E` | Savings/positive |
| `--warning` | `#B86A00` | `#F2B45C` | Cap/rate-limit/inferred caution |
| `--danger` | `#C23B3B` | `#F07A7A` | Errors/destructive |
| `--focus` | `#1F6A54` | `#4FB08E` | Focus ring (2px outline + offset) |

**Contrast (WCAG AA):** body text on `--bg`/`--surface` ≥ 7:1; muted text ≥ 4.5:1; large text/UI components ≥ 3:1. Never use color alone to convey meaning (pair with icon/text/badge).

### 1.6 Responsive breakpoints (mobile-first)

| Breakpoint | Width | Layout behavior |
|---|---:|---|
| `base` (mobile) | 0–639px | Single column; stacked KPI cards (2-up grid for small KPIs ok); table becomes card list; sticky bottom CTA optional; touch targets ≥ 44px |
| `sm` | 640px | Wider form rows; 2-col KPI grid |
| `md` | 768px | Side-by-side intake/review cues; table gains columns |
| `lg` | 1024px | Full layout: hero + form; results 2-col (chart + summary); table full |
| `xl` | 1280px | Max content width 1120px centered; generous margins |

**Mobile-first rules:** primary action visible without horizontal scroll; numeric inputs use `inputmode="numeric"`; no hover-only interactions; charts readable at 320px width (fallback to stacked bars/list).

## 2. Screen-by-Screen Specifications

### 2.1 Cold Landing + Intake Page (`/`)

**Purpose:** convert cold traffic to a calculated result in < 60 seconds.

#### Hero section (above the fold)
- **Eyebrow:** `Free LLM cost calculator` (small pill).
- **Headline:** “See how much you’re overpaying for LLMs.”
- **Subhead:** “Model your workload, apply real optimization levers, get a deterministic savings estimate. No login.”
- **Trust row (3 items):** `Deterministic math` · `No login` · `Your draft stays in your browser` (icons + short labels).
- **Primary CTA scroll anchor:** `Calculate my savings` (scrolls to intake).
- **Secondary link:** `See an example` (loads a sample workload; clearly labeled as example).
- **No modal. No email gate.** Hero stays lightweight (no heavy hero image; CSS/SVG only) for LCP.

#### Intake area (two modes, one page)
A segmented control: `Describe it (AI)` | `Enter manually`. Default: `Describe it (AI)` with manual form visible below/alongside (never hidden behind a dead end).

**A. Plain-English AI intake panel**
- **Textarea:** label “Describe your LLM workload”; placeholder example: “We run ~200k GPT-4o requests/month for support chat. About 2,000 input tokens and 400 output tokens per call. Roughly half the prompt is the same system message. Low latency needed.”
- **Character counter:** `0 / 4,000` (live; turns warning at 3,800; error/red at >4,000; submit disabled over limit).
- **Example chips (click to fill/append):** `Support chatbot` · `RAG search` · `Batch summarization` · `Agent workflow` (4 chips; keyboard focusable).
- **Submit button:** `Parse my workload` (primary). Disabled when empty/over limit/in-flight.
- **Loading state:** button shows spinner + `Analyzing workload…`; textarea disabled; 10s max wait (matches server timeout) then fallback messaging.
- **Privacy note:** “We only use this text to build your estimate. Don’t paste secrets or PII.” (small muted text).
- **Fallback banner (non-blocking, warning tone):** shown on AI unavailable/timeout/invalid/cap/rate-limit:
  - Title: `AI intake unavailable`
  - Body (cap case): `AI intake is temporarily unavailable because today's usage limit was reached. You can still enter your workload manually.` (exact message per TRD §4.3)
  - Body (timeout/invalid): `We couldn't parse that automatically. Your text is preserved — fill or adjust the form below.`
  - Action: `Use manual form` (focuses first form field). No auto-retry loop.

**B. Multi-line manual workload form**
- **Section header:** `Your workload` + `Add line` button.
- **Row/card per workload line** (card on mobile, table-row on desktop). Fields:
  | Field | Control | Default | Validation / notes |
  |---|---|---|---|
  | Label (optional) | text | `Workload 1` | max 80 chars; not shown on public share by default |
  | Provider | select | OpenAI | 6+ providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Hosted open-weight Llama Groq/Together) |
  | Model | select (filtered by provider) | provider flagship | shows tier badge (Flagship/Mid/Small) |
  | Monthly requests | numeric input | `100000` | integer ≥ 0; `inputmode=numeric` |
  | Avg input tokens / req | numeric input | `1000` | integer ≥ 0 |
  | Avg output tokens / req | numeric input | `400` | integer ≥ 0 |
  | Task type | select | `Chat / Support` | options: Chat/Support, RAG/Knowledge, Summarization, Extraction/Classification, Coding/Agent, Other (informational; informs copy, not engine math unless mapped) |
  | Quality requirement | select (maps to latency/quality tolerance) | `Balanced` | `High (flagship OK)` / `Balanced` / `Cost-sensitive` (maps to `latencyTolerance`/downgrade eligibility per TRD; label clear) |
  | Prefix caching % | slider + numeric | `0` | 0–100%; helper “% of input that’s repeated (system prompt/context)” |
  | Batchable % | slider + numeric | `0` | 0–100%; helper “% of requests not latency-sensitive” |
  | Remove / Duplicate | icon buttons | — | min 1 line; soft cap 20; confirm not needed |
- **Add line:** appends a row with sensible defaults; scrolls into view.
- **Pricing note:** small footer “Pricing: <version> (last verified [VERIFY]). Estimates only.” link to “How we calculated this”.
- **Persistence indicator:** subtle `Draft saved locally` / `Saving…` text near form title; `Clear draft` text button (confirm inline). Uses `localStorage` key `meterline:workload:v1`.

### 2.2 Inferred-Field Review Step

**Purpose:** make AI assumptions transparent and editable before any math runs.

- Triggered after successful `POST /api/intake`. The manual form is populated with returned lines.
- **Review banner (info tone):** `Review your workload` — “We inferred some fields from your description. Check the highlighted values before calculating.” 
- **Visual distinction for inferred values:**
  - Field wrapper gets subtle `--accent` background/border tint.
  - Badge: `Inferred` (small pill, warning/accent color, icon `~` or sparkle-off neutral) next to field label.
  - User-edited inferred field loses `Inferred` badge and tint (becomes normal) once modified.
  - Legend: `Highlighted = inferred from your text. Edit anything.`
- **Inline editing:** all fields remain fully editable (same controls as manual form).
- **Per-line confidence note:** if AI returned warnings (e.g., “defaulted monthlyRequests”), show inline muted note under the line.
- **Explicit calculate trigger:** primary button `Calculate savings` (sticky on mobile bottom bar when scrolled past form). No auto-calculation on AI response.
- **Secondary:** `Back to description` (preserves text) and `Start over`.

### 2.3 Results Page / Results Section (Screenshot-Ready)

Rendered on the same page below intake after calculation (anchor `#results`, smooth scroll). Also powers `/r/[slug]` read-only view.

#### Headline KPI cards (4 cards, row)
| KPI | Value | Subtext |
|---|---|---|
| Current monthly spend | `$X,XXX` | “Based on current models/rates” |
| Optimized monthly spend | `$X,XXX` | “After selected levers” |
| Monthly savings | `$X,XXX` (`YY%`) | green when > 0; neutral when 0 |
| Annual savings | `$XX,XXX` | `monthly × 12` |

- Large tabular numbers; delta arrow; compact on mobile (2×2 grid).
- Microcopy under KPIs: `Deterministic estimate · Pricing v<version> · <date>`.

#### Lever contribution chart
- **Type:** horizontal stacked bar / waterfall-style contribution bar (simple, readable). Fallback: ordered list with bars (accessible, no canvas dependency).
- **Segments (in lever order):** Downgrade, Routing, Caching, Batch, Meterline 20% committed discount. Colors: distinct tints within green/teal family plus neutral for baseline; labeled with $ and %.
- **Must reconcile:** segment labels sum to total savings; show `Total $X,XXX/mo`.
- **Legend + tooltip:** keyboard/focus accessible; tooltip shows exact $ and reason.
- **Library:** Recharts (SVG) or equivalent lightweight SVG; no heavy chart bundle.

#### Per-line breakdown
- **Desktop:** table. **Mobile:** stacked cards.
- Columns/fields: Workload (label/model), Current model, Recommended setup, Baseline/mo, Optimized/mo, Savings, Why (1-sentence reason), Levers applied (chips).
- “Why” example: “Downgraded to mid-tier for balanced latency and cached 40% of repeated prompt tokens.”
- Rows with inferred inputs show small `inferred inputs` marker.
- Expand row for lever detail (per-lever deltas, warnings).

#### Top-3 model comparison (per line)
- Selector/tab for workload line (default: highest-spend line).
- 3 cards/columns: `Current`, `Alternative 1`, `Alternative 2` (cheapest viable).
- Each: model name, provider, tier badge, estimated monthly $, delta vs current, tradeoff note (quality/latency/capability) — factual, labeled `Estimate`. **[VERIFY]** capability notes.
- Recommended card outlined with `Recommended` badge.

#### “How we calculated this” (expandable)
- Accordion (`<details>`/disclosure). Contents: lever order, non-double-counting statement, pricing version/date/source note, assumptions (Meterline 20% applied last on optimized subtotal), and that results are estimates.

### 2.4 Conditional Callouts

Rules evaluated from `totals.monthlySavingsUsd`:

| Condition | UI |
|---|---|
| **>$1,000/mo** | **High-savings Meterline CTA** (primary panel): “You could save $X,XXX/mo.” Headline + “Lock in an extra 20% with Meterline committed pricing.” Button: `Talk to Meterline` / `Get committed pricing` (**[VERIFY]** URL). Secondary: `Email me this report`. Trust note: “No spam. We’ll send your report and one follow-up option.” |
| **$50–$1,000/mo** | **Mid-savings capture** (soft): “Nice win — $X/mo back.” Primary: `Email me this report`. Secondary text link: `Learn about Meterline committed pricing` (**[VERIFY]**). |
| **<$50/mo** | **Honest “already efficient” state** (no sales CTA): “You’re already running lean.” Body: “Based on these inputs, optimization headroom is small (<$50/mo). That’s a good sign.” Offer: `Get price-drop alerts` (post-MVP feature) shown as disabled/“coming soon” or replaced with neutral `Copy share link`; optional email capture copy: “Send me this report” (non-pushy). No Meterline sales push. |

Also handle: **$0 / no savings** as “already efficient”; **negative/invalid** should not occur (engine guards).

### 2.5 Lead Capture Modal/Drawer & Share Bar

#### Lead capture (post-results)
- **Placement:** inline card below results + optional drawer/modal opened by `Email me this report`. Modal preferred on desktop, bottom drawer on mobile.
- **Fields:** Email (required). Optional (behind `Add details (optional)` expand): Company, Role, Monthly LLM spend band (`<$500`, `$500–$2k`, `$2k–$10k`, `$10k+`, `Prefer not to say`).
- **Hidden honeypot field** (offscreen, `aria-hidden`, no label for humans).
- **Consent/copy:** “Send my report and share link. No spam.” 
- **Submit:** `Send report`. Loading/success/error states.
- **Success:** “Report sent to <email>. Copy your share link.” Shows share URL.
- **Errors:** rate-limit (`Too many requests. Please try again later.`), invalid email, server error (retry).

#### Share bar
- Visible on results (and on `/r/[slug]`).
- Actions: `Copy link` (primary small), `Share on X`, `Share on LinkedIn`.
- Copy feedback: `Copied` toast/inline state for 2s.
- URL format: `https://<domain>/r/<slug>`.

### 2.6 Public Share Page (`/r/[slug]`) & Dynamic OG Card

#### Public share page
- **Route:** `/r/[slug]` (public, no auth). Renders saved snapshot only.
- **Banner:** `Shared estimate · Read-only` + `Create your own` CTA linking to `/`.
- **Content:** same KPI cards, lever chart, per-line breakdown, top-3 comparison, “How we calculated this”. No email/company/PII; no raw intake text.
- **Metadata:** `noindex, nofollow` by default. **[VERIFY]**.
- **404:** friendly “This report link is invalid or expired.” + CTA to home.
- **Performance:** server-rendered; minimal client JS.

#### Dynamic OG / Twitter card (1200×630)
- **Route:** `/r/[slug]/opengraph-image` (Next.js OG image, `@vercel/og`) **[VERIFY]** or static template.
- **Layout (1200×630, safe margins 64px):**
  - Top-left: Meterline wordmark.
  - Eyebrow: `LLM cost estimate`
  - Main headline: `Save $X,XXX/month` (or `Estimated LLM savings`) — large.
  - Subline: `Current $X,XXX/mo → Optimized $X,XXX/mo · YY% lower`
  - Footer: `meterline.ai` (or final domain **[VERIFY]**) · `Deterministic estimate · No PII`
  - Simple lever bar visual (optional) using brand colors; high contrast.
- **Twitter:** `summary_large_image` card; same image.
- **No PII:** never include email, company, raw text, or labels that may contain PII.

## 3. Key Interaction & Error States

| State | Trigger | UI behavior |
|---|---|---|
| **Empty** | No workload lines | Show empty form with one default row + example prompt; disable calculate until valid. |
| **Draft restored** | `localStorage` found on load | Restore silently; toast “Draft restored” with `Clear draft` action. |
| **AI loading** | Intake submit | Button spinner, textarea disabled, `Analyzing workload…`, 10s timeout. |
| **AI invalid JSON / schema fail** | 422 | Non-blocking warning banner; preserve text; focus manual form; no crash. |
| **AI timeout/unavailable** | 503/timeout | Same fallback banner; manual form fully usable. |
| **$5/day spend cap reached** | 429 `AI_DAILY_CAP_REACHED` | Exact message (TRD §4.3) in warning banner; manual form usable; typed text preserved; no retry loop. |
| **Rate limit (intake/capture/share)** | 429 `RATE_LIMITED` | Inline message “Too many requests. Please try again later.” + respect `Retry-After` (disable submit until elapsed). |
| **Form validation errors** | Invalid field | Inline field error (`aria-describedby`), red border, summary on submit attempt; focus first invalid field. |
| **Calculation success** | Engine returns | Scroll to results; announce via `aria-live="polite"` “Estimate ready: save $X/month”. |
| **Already efficient (<$50/mo)** | Result threshold | Honest neutral panel; no aggressive CTA. |
| **Email send failure** | Resend error | Lead saved if DB write succeeded; show “Report saved, but email couldn’t be sent. Copy your link.” |
| **Share creation failure** | API error | Show retry; keep results visible. |
| **404 share** | Unknown slug | Friendly not-found + CTA home. |

**Form validation rules (mirror Zod):** required numeric fields; integers ≥ 0; percentages 0–100; max 20 lines; label ≤ 80 chars; intake text ≤ 4,000 chars; email valid format.

## 4. Accessibility & Performance Targets (Lighthouse Mobile)

### 4.1 Accessibility (target ≥ 90, WCAG AA)

- **Semantic HTML:** landmarks (`header`, `main`, `section`, `footer`), real headings (no skipped levels), `<table>` for breakdown on desktop, labeled lists on mobile.
- **Keyboard navigation:** all controls focusable; visible focus ring (2px `--focus`, offset 2px); no keyboard traps; modal/drawer traps focus and restores on close; Escape closes.
- **Forms:** every input has a visible `<label>`; helper/error text linked via `aria-describedby`; errors use `aria-invalid`; required indicated in text.
- **ARIA/live regions:** results announcement `aria-live="polite"`; toasts `role="status"`; error banners `role="alert"` where appropriate.
- **Color/contrast:** meets AA (see tokens); savings not color-only (icons/+/-/labels).
- **Motion:** `prefers-reduced-motion: reduce` disables smooth-scroll/animations.
- **Touch targets:** ≥ 44×44px on mobile.
- **Charts:** SVG with text labels/legend; data table or accessible summary available (toggle “View as table” or table is the primary on mobile).
- **Images/icons:** decorative icons `aria-hidden`; OG/logo have alt text.
- **Language:** `lang="en"`.

### 4.2 Performance (target ≥ 85 mobile)

- **LCP:** hero text/SVG only; no blocking hero image; `next/font` with `display: swap`; critical CSS inlined by Next.
- **JS budget:** minimal client JS; server components by default; chart loaded dynamically (`next/dynamic`, ssr: false) below fold.
- **CLS:** fixed dimensions/skeletons for KPI cards/chart; no layout-shifting banners (reserve space or animate height).
- **INP:** debounced localStorage saves; engine runs locally (fast) with small input; no heavy main-thread work.
- **Images:** SVG for logo/OG source where possible; no unoptimized large images.
- **Caching:** static assets immutable; share pages ISR/SSR with safe cache headers (no PII).

### 4.3 Best Practices (target ≥ 90)

- HTTPS only; no mixed content; no console errors.
- No client-side secrets; secure headers (CSP baseline, X-Content-Type-Options, Referrer-Policy, Permissions-Policy).
- `noindex` on share pages as decided.
- Valid HTML, accessible names, no deprecated APIs.

## 5. Component Inventory (MVP)

| Component | Notes |
|---|---|
| `AppHeader` | Wordmark + optional “Pricing verified [VERIFY]” badge |
| `Hero` | Headline, subhead, trust row, CTA |
| `IntakeModeSwitch` | AI / Manual segmented control |
| `AiIntakePanel` | Textarea, counter, example chips, submit, fallback banner |
| `WorkloadForm` / `WorkloadLineRow` | Multi-line editable form |
| `InferredBadge` | “Inferred” pill + legend |
| `CalculateBar` | Primary CTA + pricing note |
| `ResultsKpis` | 4 KPI cards |
| `LeverChart` | Stacked/waterfall contribution (Recharts) |
| `LineBreakdownTable` | Table/cards + expandable lever detail |
| `ModelComparisonCards` | Top-3 comparison |
| `AssumptionsAccordion` | “How we calculated this” |
| `SavingsCallout` | Conditional >$1000 / $50–$1000 / <$50 |
| `LeadCaptureForm` | Email + optional fields + honeypot |
| `ShareBar` | Copy/X/LinkedIn |
| `PublicShareBanner` | Read-only + “Create your own” |
| `Toast/InlineAlert` | Success/warn/error feedback |

## 6. Copy Guidelines (MVP)

- Use plain language: “monthly requests”, “input/output tokens”, “repeated prompt”.
- Be explicit about estimates: “estimate”, “based on your inputs”, “deterministic math”.
- Avoid hype: no “guaranteed savings”; use “could save”.
- Error copy is actionable and calm.
- CTA copy by band: >$1000 “Lock in committed pricing”; <$50 “You’re already running lean”.

## 7. Post-MVP (Out of Scope)

- Live spot-check, CSV import, price-change email alerts, embeddable widget (per PRD). 
- Dark-mode toggle (tokens ready), saved accounts, team dashboards, PDF export.
- These must not appear as active MVP UI (no dead buttons). If mentioned, label “Coming soon” only where product-approved. **[VERIFY]**.
