# Build Log — Meterline LLM Cost Optimizer

> **Location:** Repository root (`/BUILD_LOG.md`)  
> **Git verification:** Cross-checked against real `git log --date=short` (18 commits across 2 distinct calendar days: `2026-12-20` and `2026-12-21`).  
> **Honesty note:** No commits are backdated or fabricated. Replace `[ACTUAL_HOURS]` on Days 5 and 6 with your exact wall-clock hours before submitting.

## Day 1 — 2026-12-16
**Hours worked:** 0
**Shipped today:** None — college final ETE exams were being conducted, so I could not build or focus on the project.
**Learned:** With exams dominating the week, the eventual build will need a tight, strictly scoped MVP rather than extra features.
**Stuck on:** Final ETE exam schedule.
**Tomorrow:** Final ETE exams continue.

## Day 2 — 2026-12-17
**Hours worked:** 0
**Shipped today:** None — college final ETE exams were being conducted, so I could not build or focus on the project.
**Learned:** Keeping the cost math pure and deterministic (separate from any optional LLM intake) reduces risk when time is compressed.
**Stuck on:** Final ETE exam schedule.
**Tomorrow:** Final ETE exams continue.

## Day 3 — 2026-12-18
**Hours worked:** 0
**Shipped today:** None — college final ETE exams were being conducted, so I could not build or focus on the project.
**Learned:** Focusing on the core loop — workload input, auditable lever math, and PII-free share links — matters more than polish-heavy extras.
**Stuck on:** Final ETE exam schedule.
**Tomorrow:** Final ETE exams wrap up.

## Day 4 — 2026-12-19
**Hours worked:** 0
**Shipped today:** None — college final ETE exams were being conducted, so I could not build or focus on the project; exams wrapped up today and I prepared to go all-in during the final 2-day sprint.
**Learned:** Locking down the 6-provider lineup, sequential non-double-counting lever order, and exact root-doc deliverables before writing code avoids mid-sprint churn.
**Stuck on:** Final ETE exams concluding; zero code started yet.
**Tomorrow:** Initialize the repo, specs, and Next.js project skeleton to kick off the full 2-day sprint.

## Day 5 — 2026-12-20
**Hours worked:** [ACTUAL_HOURS] *(please confirm your exact wall-clock hours before submitting)*
**Shipped today:** Connected GitHub repo (`Aashu31/meterline-llm-cost-optimizer`), wrote the full specification/template documentation set, and initialized the Next.js skeleton (5 commits):
- `38368c9` — Added root engineering/product doc templates (`ARCHITECTURE.md`, `BUILD_LOG.md`, `CUSTOMER_CONVERSATIONS.md`, `DEVLOG.md`, `GTM.md`, `LANDING_COPY.md`, `METRICS.md`, `MODEL_TIERS.md`, `PRICING_SOURCES.md`, `PROMPTS.md`, `README.md`, `RETRO.md`, `TESTS.md`, `UNIT_ECONOMICS.md`) plus supporting specs under `docs/` (`PRD.md`, `TRD.md`, `UI_UX_DESIGN.md`, `DATABASE_SCHEMA.md`, `BACKEND_SCHEMA.md`, `AUTH_AND_AUDIT.md`, `GOVERNANCE.md`, `IMPLEMENTATION_PLAN.md`, `TASK_BREAKDOWN.md`, `PROJECT_STATE.md`).
- `c32d0ef` / `31d7c7c` / `9c814b6` — Recorded GitHub repo connection and updated `.gitignore` so local-only `TEAM_MEMORY.md` stays untracked.
- `8349cf7` — Initialized Next.js + TypeScript + Tailwind + ESLint + Vitest skeleton with initial `src/data/models.ts`, `src/data/tiers.ts`, `src/lib/cost-engine/types.ts`, `app/` boilerplate, and `src/tests/data-integrity.test.ts`.
**Learned:** Putting initial boilerplate under root `app/` alongside `src/` created split-root confusion, and starter dependency choices (`vitest` version and Next 16 script rules) needed explicit cleanup before building features.
**Stuck on:** Initial skeleton still had stub files and unconfigured DB/API credentials; deferred feature implementation to Day 6.
**Tomorrow:** Execute Phases 1–5 end-to-end — clean `src/app/` scaffold + CI, deterministic cost engine, UI + AI intake, Postgres + spend cap + share loop, security hardening, production deploy, and final verification.

## Day 6 — 2026-12-21
**Hours worked:** [ACTUAL_HOURS] *(please confirm your exact wall-clock hours before submitting)*
**Shipped today:** Built, tested, hardened, deployed to production, and documented the entire application across 13 commits:
- `abd8d08` — **Phase 1 (Scaffold, CI & Registry):** Unified everything under `src/app/`, added `.github/workflows/ci.yml` (Node 20: `lint` → `typecheck` → `test`) and `.env.example`, pinned `vitest@3.2.7` in `devDependencies`, populated `src/data/models.ts` (6 providers, 18 models) and `src/data/tiers.ts`, and moved tests to `tests/smoke.test.ts` + `tests/data-integrity.test.ts`.
- `9af1abf` — **Phase 2 (Deterministic Cost Engine):** Implemented pure TypeScript sequential engine (`src/lib/cost-engine/engine.ts`, `types.ts`, `index.ts`) and `tests/cost-engine.test.ts` proving strict non-double-counting (`downgrade → caching → batch → routing → 20% committed discount`) within `$0.01`.
- `44f9e79` — **Phase 3 (Workload Form, AI Intake & Results UI):** Added Zod validation (`src/lib/validation/workload.ts`, `intake.ts`), `localStorage` draft persistence (`src/hooks/useWorkloadPersistence.ts`), multi-line `WorkloadForm` + `WorkloadLineCard`, optional plain-English AI intake (`POST /api/intake`, `src/lib/intake-prompt.ts`, `PlainEnglishIntake`, `InferredBadge`) with graceful manual fallback, and full Results Dashboard (`ResultsView`, `ResultsSummaryHeader`, `LeverBreakdownChart`, `LineBreakdownCard`, `ConditionalCtaBanner`) plus tests (`workload-validation`, `intake-validation`, `results-format`).
- `f3294f3` — **Phase 4 (Postgres, Spend Cap, Email & Share Loop):** Added `src/lib/db/schema.sql` (`reports`, `workload_lines`, `leads`, `api_usage_logs`, `daily_llm_spend`), parameterized `pg` client (`src/lib/db/index.ts`), guardrails (`src/lib/security/guardrails.ts` — salted SHA-256 IP hashing, sliding-window rate limits, atomic `$5/day` spend cap), API routes (`/api/health`, `/api/reports`, `/api/reports/[slug]`, `/api/leads`, `/api/og/[slug]`), Resend email helper (`src/lib/email/resend.ts`), `LeadCaptureModal`, read-only `/r/[slug]` share page, and `tests/security-and-reports.test.ts`.
- `f09ff1b` / `ba927c5` — **Phase 5 (A11y & Security Hardening):** Added `Permissions-Policy` and env-aware CSP in `next.config.ts`, `escapeHtml` + `http(s):`-only URL checks in `src/lib/email/resend.ts`, `POST /api/reports` rate limiting, `413` body-size caps (`isBodyTooLarge`), a11y fixes (`viewport`, modal focus, `aria-live`), removed 4 unused `public/*.svg` files, and expanded `tests/security-and-reports.test.ts` (37 total tests across 7 files).
- `cb07377` / `2d56aa0` / `006855d` — **Docs Sync:** Upgraded `README.md` with Mermaid architecture diagram, env table, and 5 trade-off decisions; synced `ARCHITECTURE.md`, `TESTS.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `DEVLOG.md`, `RETRO.md`, and `docs/PROJECT_STATE.md` against actual code.
- `0475aed` / `1f8ac90` / `66a7bef` / `7a8fb8c` — **Production Deploy & Live Assets:** Provisioned Neon Postgres (`meterline-prod`, `aws-us-east-2`, Postgres 17) with all 5 tables, configured Vercel env vars (`DATABASE_URL`, `IP_HASH_SALT`, `DAILY_LLM_SPEND_CAP_USD`, `NEXT_PUBLIC_APP_URL`), verified `https://meterline-llm-cost-optimizer-iota.vercel.app` end-to-end (`/`, `/api/health`, `/api/intake` fallback, `/api/reports`, `/r/hQFXbb1H_VYeyiSJ`, `/api/og/hQFXbb1H_VYeyiSJ`), captured 3 real screenshots (`docs/screenshots/`) and a 43.8s `1280×720` H.264 walkthrough video (`docs/demo/meterline-demo.mp4`), fixed lever-order wording in `LANDING_COPY.md:43`, and recorded real Lighthouse Mobile scores in `TESTS.md` (`/` `87/100/96/100`, `/r/hQFXbb1H_VYeyiSJ` `82/100/100/90`).
**Learned:** Running real `lint`/`typecheck`/`test`/`build` caught framework mismatches immediately: `vitest@5.1.2` broke Node 20 CI (pinning `vitest@3.2.7` fixed it), Next.js 16 removed `next lint` and forbade `export const runtime = "nodejs"` under `cacheComponents: true`, and `await params` in `/r/[slug]` required `<Suspense>`. Keeping every lever strictly sequential ensured prompt caching ran on the post-downgrade active model rather than double-counting against GPT-4o, and keeping graceful fallbacks meant the calculator stayed fully usable when `LLM_API_KEY` or `RESEND_API_KEY` were unset.
**Stuck on:** Hit three real blockers and resolved them: (1) a broken untracked draft `workload-validation-schema.ts` breaking Phase 1 lint/build, (2) missing GitHub OAuth `workflow` scope blocking push of `.github/workflows/ci.yml` (fixed via `gh auth refresh -h github.com -s workflow`), and (3) a transient initial Lighthouse Mobile run where two JS chunks aborted (`statusCode -1`, Perf `55`) before a clean rerun returned Perf `87`. Remaining non-code items: real buyer interviews in `CUSTOMER_CONVERSATIONS.md` and final confirmation of exact Days 5–6 hours above.
**Tomorrow:** Confirm exact hours worked in this log, add any completed real interview notes to `CUSTOMER_CONVERSATIONS.md`, and submit via the Google Form before 11:59 PM IST.
