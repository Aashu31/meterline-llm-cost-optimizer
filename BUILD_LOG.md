# Build Log — Meterline LLM Cost Optimizer

> **Location:** Repository root (`/BUILD_LOG.md`)  
> **Status:** Cross-checked against real `git log --date=short` (`2026-12-20` and `2026-12-21`).  
> **Honesty note:** Days 1–4 had zero coding because final ETE exams were being conducted; no commits are backdated or fabricated. Verify exact wall-clock hours worked before final submission where marked `[FILL_IN_HOURS]`.

## Day 1 — YYYY-MM-DD
**Hours worked:** 0
**Shipped today:** None — final ETE exams were being conducted; could not focus on the build.
**Learned:** Needed to keep scope ruthlessly tight for the post-exam sprint.
**Stuck on:** Exam schedule.
**Tomorrow:** Final ETE exams continuing.

## Day 2 — YYYY-MM-DD
**Hours worked:** 0
**Shipped today:** None — final ETE exams were being conducted; could not focus on the build.
**Learned:** Prioritised MVP requirements so the core engine and share loop could ship in a focused sprint.
**Stuck on:** Exam schedule.
**Tomorrow:** Final ETE exams continuing.

## Day 3 — YYYY-MM-DD
**Hours worked:** 0
**Shipped today:** None — final ETE exams were being conducted; could not focus on the build.
**Learned:** Separated deterministic cost math from optional AI intake early to keep the architecture auditable.
**Stuck on:** Exam schedule.
**Tomorrow:** Final ETE exams continuing.

## Day 4 — YYYY-MM-DD
**Hours worked:** 0
**Shipped today:** None — final ETE exams were being conducted; could not focus on the build.
**Learned:** Locked the 6-provider lineup and sequential lever order on paper before touching code.
**Stuck on:** Exam schedule.
**Tomorrow:** Start full build sprint after ETE exams.

## Day 5 — 2026-12-20
**Hours worked:** [FILL_IN_HOURS]
**Shipped today:** Connected GitHub repo (`Aashu31/meterline-llm-cost-optimizer`), added the documentation/spec set and templates (`38368c9`, `c32d0ef`, `31d7c7c`, `9c814b6`), and initialized the Next.js project skeleton (`8349cf7`).
**Learned:** Initial draft stubs under `src/` and `app/` needed strict TypeScript cleanup, Next 16 script alignment, and a single `src/app/` App Router root.
**Stuck on:** Pricing verification and live DB/API credentials pending configuration.
**Tomorrow:** Execute Phases 1–5 end-to-end: clean scaffold + CI, deterministic cost engine, workload form + AI intake + results UI, Postgres + spend cap + share loop, security hardening, and docs sync.

## Day 6 — 2026-12-21
**Hours worked:** [FILL_IN_HOURS]
**Shipped today:** Completed the full application sprint and pushed to `main`:
- `abd8d08` — Phase 1: `src/` scaffold, `.github/workflows/ci.yml`, `.env.example`, `vitest@3.2.7` (Node 20 compatible), `types.ts`, 18-model `models.ts`, `tiers.ts`, smoke + data-integrity tests (7 tests).
- `9af1abf` — Phase 2: pure deterministic sequential cost engine (`src/lib/cost-engine/`) + 7 engine tests incl. non-double-counting proof (14 tests total).
- `44f9e79` — Phase 3: Zod validation schemas, `localStorage` persistence (`meterline_workload_v1`), multi-line `WorkloadForm`, `POST /api/intake` + `PlainEnglishIntake`, results dashboard, landing copy + FAQ (31 tests total).
- `f3294f3` — Phase 4: Postgres `schema.sql` + parameterized `pg` client, salted IP hashing + rate limits + atomic `$5/day` spend cap, `POST /api/reports`, `GET /api/reports/[slug]`, `POST /api/leads` + Resend email helper, `GET /api/health`, `GET /api/og/[slug]`, `/r/[slug]`, `LeadCaptureModal` (35 tests total).
- `f09ff1b` — Phase 5: security headers, a11y fixes (`viewport`, read-only header cleanup, modal email focus, `aria-live="polite"`), initial docs sync.
- `cb07377` / `2d56aa0` — Polished reviewer-ready root `README.md` with Mermaid diagram, env table, 5 decisions, and deliverable map.
- `ba927c5` — Security hardening pass: `Permissions-Policy` + env-aware CSP, `escapeHtml` + `http(s):` URL validation, `POST /api/reports` rate limit, `413` body-size caps, removed 4 unused `public/*.svg` files, added 2 security tests (37 tests total).
**Learned:** Next.js 16 `cacheComponents: true` forbids `export const runtime = "nodejs"` and requires `await params` inside `<Suspense>`. Vitest 5 required Node 22+ and broke Node 20 CI, so pinning `vitest@3.2.7` kept CI green.
**Stuck on:** Initially blocked on pushing `.github/workflows/ci.yml` due to missing GitHub OAuth `workflow` scope (resolved via `gh auth refresh -h github.com -s workflow`). Remaining human steps: live Vercel/Postgres/Resend deploy, Lighthouse mobile scores, real screenshots/video, and 3 real interviews in `CUSTOMER_CONVERSATIONS.md`.
**Tomorrow:** Deploy live, capture Lighthouse mobile + screenshots + demo video, fill real interview notes, re-verify live pricing pages, and submit.
