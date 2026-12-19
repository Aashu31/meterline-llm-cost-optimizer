# Implementation Plan — Meterline LLM Cost Optimizer

> **Status:** Draft (execution-ready)  
> **Last updated:** 2026-12-20  
> **Companions:** `docs/PRD.md`, `docs/TRD.md`, `docs/UI_UX_DESIGN.md`, `docs/FLOW_STRUCTURE.md`, `docs/DATABASE_SCHEMA.md`, `docs/BACKEND_SCHEMA.md`, `docs/AUTH_AND_AUDIT.md`, `docs/GOVERNANCE.md`, `docs/TASK_BREAKDOWN.md`  
> **Deadline:** 6-day window, final submission by **11:59 PM IST** on Day 6. **[VERIFY]** exact calendar dates; map Day 1–Day 6 in `BUILD_LOG.md`.

## 1. Delivery Rules (apply every day)

- **MVP first.** Bonus features (live spot-check, CSV import, price alerts, embeddable widget) are strictly deferred until MVP + tests + CI + deploy pass.
- **Deterministic boundary.** LLM only for `/api/intake` parsing; all math/recommendations deterministic.
- **Daily commit + log.** Commit on each distinct calendar day (target ≥ 5 days). Update `BUILD_LOG.md` same day.
- **No secrets / no fake data.** `.env.example` only; no fabricated interviews/pricing.
- **CI green before merge.** Lint, type-check, tests, build.

## 2. 6-Day Phased Schedule (matches `BUILD_LOG.md`)

### Day 1 — Foundation, pricing, deterministic engine
**Goal:** runnable repo, CI, DB schema, verified-source pricing/model scaffolds, tested cost engine.

| Deliverable | Details |
|---|---|
| Repo setup | Next.js App Router + TS + Tailwind + pnpm; base layout; `.env.example`; `.gitignore` |
| CI | `.github/workflows/ci.yml` running lint/typecheck/test/build |
| DB schema | Drizzle/Prisma schema + migration for `reports`, `workload_lines`, `leads`, `api_usage_logs`, `daily_llm_spend` (per `DATABASE_SCHEMA.md`) |
| Pricing sources | `PRICING_SOURCES.md` with official URLs + checked dates (`[VERIFY]` values marked) |
| Model tiers | `MODEL_TIERS.md` with 6+ providers, flagship/mid/small mapping, public benchmark notes |
| Core cost engine | `src/lib/engine/types.ts`, `pricing.ts`, `calculate.ts` implementing lever order (downgrade→routing→caching→batch→Meterline 20%) |
| Tests | ≥5 engine tests incl. non-double-counting proof + edge cases |

**Exit criteria:** `pnpm lint && pnpm typecheck && pnpm test -- --run && pnpm build` pass locally/CI; engine totals reconcile.

### Day 2 — Intake UI, persistence, AI intake API
**Goal:** user can enter workload manually or via AI intake; draft persists.

| Deliverable | Details |
|---|---|
| Multi-line workload form | Provider/model/tokens/requests/prefix%/batch%/quality fields; add/remove/duplicate; validation |
| `localStorage` persistence | Versioned draft save/restore/clear (`meterline:workload:v1`) |
| `/api/intake` | Server-side LLM parse, 4k-char cap, 10s timeout, Zod validation, inferred-field flags, cap/rate-limit guards |
| Manual fallback | Non-blocking banner on timeout/invalid JSON/429 cap/503; text preserved; manual form usable |
| `PROMPTS.md` | Intake system prompt, schema contract, safety notes, fallback behavior |
| Tests | ≥2 LLM output validation tests (valid pass, invalid rejected) |

**Exit criteria:** AI success populates inferred editable form; AI failure falls back cleanly; no auto-calc.

### Day 3 — Results, chart, comparisons, conditional states
**Goal:** screenshot-ready deterministic results.

| Deliverable | Details |
|---|---|
| Results page/section | KPI cards (current/optimized/monthly/annual), per-line breakdown table/cards, “How we calculated this” |
| Lever-contribution chart | Downgrade/routing/caching/batch/Meterline 20% segments; reconciles to totals |
| Top-3 model comparison | Current vs 2 alternatives per selected line; tradeoff notes labeled estimate |
| Conditional states | `>$1,000/mo` Meterline CTA; `$50–$1,000` soft capture; `<$50/mo` honest “already efficient” |
| Review step | Inferred badges/highlights; explicit “Calculate savings” |

**Exit criteria:** numbers reconcile across KPIs/chart/lines; mobile layout usable.

### Day 4 — Lead capture, persistence, email, safety, share/OG
**Goal:** lead-gen loop and public sharing work end-to-end.

| Deliverable | Details |
|---|---|
| `POST /api/reports` | Server-side deterministic calc + DB persistence + slug |
| `GET /api/reports/[slug]` | PII-stripped public snapshot |
| `POST /api/leads` | Validation, honeypot, DB save, Resend email; email failure non-blocking |
| Rate limiting | Per-IP limits for intake/leads/reports; hashed IP logging |
| `$5/day` cap | Atomic `daily_llm_spend` reserve/check/reconcile; 429 `AI_DAILY_CAP_REACHED` |
| `/r/[slug]` + OG | Public share page + dynamic 1200×630 OG image (no PII) |

**Exit criteria:** report saves, lead saves, email sends or degrades gracefully, share URL works in incognito, no PII in public payload.

### Day 5 — Quality, docs, interviews
**Goal:** production quality and core engineering docs.

| Deliverable | Details |
|---|---|
| Lighthouse mobile tuning | Perf ≥85, A11y ≥90, BP ≥90 on deployed URL |
| Accessibility audit | Keyboard/focus/labels/contrast/ARIA/live regions |
| Engineering docs | `ARCHITECTURE.md`, `TESTS.md`, `README.md` (root) |
| Interview start | Begin real customer interviews; log in `CUSTOMER_CONVERSATIONS.md` (no fabrication) |
| Deploy | Vercel deploy + env vars + DB migration applied |

**Exit criteria:** deployed URL works; Lighthouse thresholds met/recorded; core docs present.

### Day 6 — Entrepreneurial docs, retro, submission
**Goal:** complete submission package.

| Deliverable | Details |
|---|---|
| Entrepreneurial docs | `GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md`, `CUSTOMER_CONVERSATIONS.md` |
| `RETRO.md` | What worked, tradeoffs, what to do next |
| `BUILD_LOG.md` | Day-by-day entries matching commit history |
| Final checks | Root filenames, live URL, green CI, 5+ commit days, form readiness |
| Submission | Submit Google Form before 11:59 PM IST |

**Exit criteria:** all required root files present; CI green; URL reachable; form submitted.

## 3. Risk & Buffer Controls

| Risk | Control |
|---|---|
| **Scope creep** | Freeze MVP scope to PRD FR-1..FR-6. Bonus features only after MVP + tests + CI pass and only if Day 6 buffer remains. No new surfaces. |
| **API/LLM outage** | Manual form is primary fallback; intake errors return typed codes; cap/rate-limit degrade gracefully. App remains fully useful without LLM. |
| **DB outage / migration issue** | Test migrations locally first; keep schema minimal; `/api/health` detects DB down; fail with safe 500/503 (no PII leak). Have SQL rollback notes. |
| **Email delivery failure** | Save lead first, then send Resend; return `emailSent:false` on failure; never block report/share. |
| **Pricing verification delay** | Use checked-in config with `[VERIFY]` markers and official source URLs; do not invent rates; mark unverified in `PRICING_SOURCES.md`. |
| **Interview scheduling delays** | Start outreach Day 4/5; use async written interviews if needed; log only real conversations; do not fabricate. If zero completed by deadline, document outreach honestly. |
| **Time overrun** | Day 6 reserved for docs/submission buffer; cut polish before cutting MVP correctness/safety/tests. |
| **Rate-limit/cap store unavailable** | DB fallback counter acceptable for MVP; document choice. |

## 4. Definition of Done (project)

- [ ] MVP FR-1..FR-6 live on deployed URL.
- [ ] No-login flow works end-to-end.
- [ ] Deterministic engine reconciles; ≥8 tests pass (≥5 engine incl. non-double-counting, ≥2 LLM validation).
- [ ] CI green on main.
- [ ] Lighthouse mobile: Perf ≥85, A11y ≥90, Best Practices ≥90.
- [ ] Commits on ≥5 distinct calendar days (`git log --pretty=format:"%ad" --date=short | sort -u | wc -l`).
- [ ] Required root docs/files present (see `docs/TASK_BREAKDOWN.md` submission gate).
- [ ] No secrets, no fabricated interviews, no PII in public share payloads.
- [ ] Submitted before 11:59 PM IST.
