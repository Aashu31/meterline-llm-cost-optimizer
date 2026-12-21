# Build Log — Meterline LLM Cost Optimizer

> **Location:** Repository root (`/BUILD_LOG.md`)  
> **Git verification:** Grounded in actual repository commits across `2026-12-20` and `2026-12-21` (all work completed during the 2-day post-exam sprint; note that overnight Phase 1–3 commits landed on `2026-12-20` UTC / early `2026-12-21` IST).

## Day 1 — 2026-12-16
**Hours worked:** 0
**Shipped today:** None — college final ETE exams were being conducted, so I could not build or focus on the project during those 4 days.
**Learned:** With exams occupying the day, the upcoming build would need a strictly scoped MVP focused on core value rather than extras.
**Stuck on:** College final ETE exams.
**Tomorrow:** Final ETE exams continue.

## Day 2 — 2026-12-17
**Hours worked:** 0
**Shipped today:** None — college final ETE exams were being conducted, so I could not build or focus on the project during those 4 days.
**Learned:** Separating deterministic cost math from optional backend services keeps the calculator reliable and testable under a tight timeline.
**Stuck on:** College final ETE exams.
**Tomorrow:** Final ETE exams continue.

## Day 3 — 2026-12-18
**Hours worked:** 0
**Shipped today:** None — college final ETE exams were being conducted, so I could not build or focus on the project during those 4 days.
**Learned:** Prioritizing the core workflow — multi-line workload input, auditable lever math, and PII-free shareable links — avoids wasted effort once coding begins.
**Stuck on:** College final ETE exams.
**Tomorrow:** Final ETE exams wrap up.

## Day 4 — 2026-12-19
**Hours worked:** 0
**Shipped today:** None — college final ETE exams were being conducted, so I could not build or focus on the project during those 4 days. Exams ended today, and I was ready to commit two full 10-hour sprint days to complete the entire MVP.
**Learned:** Locking down the 6-provider lineup, sequential non-double-counting lever order, and exact repo-root deliverables before opening an editor prevents mid-sprint churn.
**Stuck on:** No code started yet while finishing final exams.
**Tomorrow:** Run a full 10-hour sprint day to scaffold the app, implement the deterministic cost engine, and ship the core calculator UI and results dashboard.

## Day 5 — 2026-12-20
**Hours worked:** 10
**Shipped today:** Completed repo architecture, pricing/tier registry, deterministic cost engine, core calculator UI, and initial test suite *(initial spec & skeleton commits on `2026-12-20` IST; Phase 1–3 commits `abd8d08`, `9af1abf`, `44f9e79` landed `2026-12-20` UTC / `01:56–02:07 IST` on `2026-12-21` during the overnight session)*:
- **Architecture & Repo Foundation (Phase 1 — `38368c9`, `c32d0ef`, `31d7c7c`, `9c814b6`, `8349cf7`, `abd8d08`):** Connected GitHub repo (`Aashu31/meterline-llm-cost-optimizer`), wrote the initial spec/deliverable doc set (`docs/` and root `.md` files), scaffolded the Next.js (App Router) + TypeScript strict mode + Tailwind CSS app unified under `src/app/`, configured `@/*` path aliases in `tsconfig.json`, `.env.example` (variable names only), `.gitignore` (keeping local-only files untracked), and `.github/workflows/ci.yml` (automated `lint`, `typecheck`, and `test` on push/PR to `main` on Node 20). Pinned `vitest@3.2.7` in `devDependencies` for Node 20 CI compatibility.
- **Pricing & Model Tier Registry:** Built `src/lib/cost-engine/types.ts`, `src/data/models.ts` (6 providers — OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Hosted Open-Weight — with 18 models across flagship, mid-tier, and small tiers traced to `PRICING_SOURCES.md`), and `src/data/tiers.ts` (6 task types × 3 quality requirements + routing split assumptions matching `MODEL_TIERS.md`), verified by `tests/smoke.test.ts` and `tests/data-integrity.test.ts`.
- **Deterministic Cost Engine & Unit Tests (Phase 2 — `9af1abf`):** Implemented `src/lib/cost-engine/engine.ts` applying sequential, non-double-counting optimization levers in strict order:
  1. Baseline monthly spend from published per-token rates
  2. Model downgrade (cheapest eligible model meeting quality requirement; `must_stay_frontier` stays flagship)
  3. Prefix/prompt caching (calculated strictly on the **post-downgrade active model**)
  4. Batch pricing (applied strictly to the batchable share of remaining post-caching spend)
  5. Routing split (easy-vs-hard share only when not already on the smallest model and quality allows)
  6. Meterline flat 20% committed capacity discount (applied strictly to the **remaining post-lever list price**)
  Verified with Vitest unit tests in `tests/cost-engine.test.ts` (including explicit non-double-counting proof reconciling within `$0.01`, plus edge cases like `0` requests, negative-input guards, `UNKNOWN_MODEL`, and `<$50/mo` already-efficient stacks).
- **Workload Form, Persistence & Results Dashboard (Phase 3 — `44f9e79`):** Created Zod validation schemas (`src/lib/validation/workload.ts`, `src/lib/validation/intake.ts`), SSR-safe `localStorage` persistence hook (`src/hooks/useWorkloadPersistence.ts`), multi-line `WorkloadForm` and `WorkloadLineCard` with inferred-field badges (`InferredBadge.tsx`), plain-English workload intake API route (`POST /api/intake`) with strict schema validation, timeout budget, inferred-field flags, and clean manual fallback banner (`PlainEnglishIntake.tsx`), plus the full Results Dashboard (`ResultsSummaryHeader`, `LeverBreakdownChart`, `LineBreakdownCard` with top-3 eligible model alternatives, and `ConditionalCtaBanner`). Added validation and formatting tests (`tests/workload-validation.test.ts`, `tests/intake-validation.test.ts`, `tests/results-format.test.ts`).
**Learned:** Running levers strictly sequentially against remaining spend prevented double-counting (especially ensuring caching math runs on the post-downgrade active model rather than the replaced flagship model). Deferring `localStorage` hydration inside `useEffect` avoided React 19 `set-state-in-effect` warnings and SSR mismatches, and pinning `vitest@3.2.7` kept automated checks compatible with Node 20 CI.
**Stuck on:** Hit and fixed three practical snags: removing a broken untracked `workload-validation-schema.ts` draft blocking Phase 1 lint/build, unifying the starter's split `app/` vs `src/app/` directory layout, and resolving a missing GitHub OAuth `workflow` scope before `.github/workflows/ci.yml` could push (`gh auth refresh -h github.com -s workflow`).
**Tomorrow:** Build Phase 4 persistence, rate limiting, `$5/day` spend cap, email delivery, shareable `/r/[slug]` and OG image routes, harden security/headers, deploy to production, sync all docs, and run the full verification gate.

## Day 6 — 2026-12-21
**Hours worked:** 10
**Shipped today:** Built backend persistence, abuse protection, public share pages, security hardening, complete docs sync, and live production deployment across the remaining sprint commits (`f3294f3`, `f09ff1b`, `cb07377`, `ba927c5`, `2d56aa0`, `006855d`, `0475aed`, `1f8ac90`, `66a7bef`, `7a8fb8c`, `5007e09`):
- **Backend Persistence & Lead Capture (Phase 4 — `f3294f3`):** Added Postgres schema (`src/lib/db/schema.sql`) and parameterized `pg` helpers (`src/lib/db/index.ts`) for `reports`, `workload_lines`, `leads`, `api_usage_logs`, and `daily_llm_spend`. Implemented `POST /api/reports` (server-side cost recalculation so client payloads cannot spoof totals), `GET /api/reports/[slug]` (strict allowlist stripping PII: email, company, role, spend band, and raw labels), `POST /api/leads` with Resend transactional email (`src/lib/email/resend.ts` with graceful failure handling), and `GET /api/health`.
- **Abuse Protection & Cost Safety:** Implemented salted SHA-256 IP hashing (`IP_HASH_SALT`), per-IP sliding-window rate limiting backed by `api_usage_logs` on `/api/intake`, `/api/leads`, and `/api/reports`, strict input character limits and `Content-Length` `413` caps (`isBodyTooLarge`), honeypot checking, and the atomic **`$5/day` spend cap** backed by `daily_llm_spend` with a clear fallback banner when reached.
- **Shareable Public URL & OG Card:** Built `/r/[slug]` read-only report page (`noindex, nofollow`) with full Open Graph and Twitter/X card metadata pointing to `GET /api/og/[slug]` (`1200×630` dynamic PNG showing headline savings and zero PII). Added `LeadCaptureModal.tsx` and expanded `tests/security-and-reports.test.ts` (37 passing tests across 7 test files).
- **End-to-End Security Hardening & Verification (Phase 5 & 6 — `f09ff1b`, `ba927c5`):** Audited all routes for XSS (`escapeHtml` + `http(s):`-only URL checks in email templates), parameterized SQL hygiene, secret leakage, and header hygiene; configured security headers in `next.config.ts` (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`, env-aware CSP); removed 4 unused `public/*.svg` files; verified accessibility (`viewport`, labels, landmarks, `aria-live` status banners, keyboard focus).
- **Complete Documentation Sync (`cb07377`, `2d56aa0`, `006855d`, `7a8fb8c`):** Updated `README.md`, `ARCHITECTURE.md`, `TESTS.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `DEVLOG.md`, `RETRO.md`, `LANDING_COPY.md`, and `docs/PROJECT_STATE.md` to match the final codebase.
- **Live Production Deployment & Verification (`0475aed`, `1f8ac90`, `66a7bef`, `7a8fb8c`):** Provisioned Neon Postgres (`meterline-prod`, `aws-us-east-2`, Postgres 17) with all 5 tables and indexes, configured Vercel environment variables (`DATABASE_URL`, `IP_HASH_SALT`, `DAILY_LLM_SPEND_CAP_USD`, `NEXT_PUBLIC_APP_URL`), verified `https://meterline-llm-cost-optimizer-iota.vercel.app` end-to-end (`GET /` `200`, `GET /api/health` `200 db: connected`, `POST /api/intake` `503` graceful fallback, `POST/GET /api/reports` with canary label stripped, `/r/hQFXbb1H_VYeyiSJ` `200 noindex`, `GET /api/og/hQFXbb1H_VYeyiSJ` `200 image/png`). Captured 3 real screenshots (`docs/screenshots/`) and a 43.8s `1280×720` H.264 walkthrough video (`docs/demo/meterline-demo.mp4`), and recorded real Lighthouse Mobile scores in `TESTS.md` (`/` `87/100/96/100`, `/r/hQFXbb1H_VYeyiSJ` `82/100/100/90`). Verified full local gate (`npm run lint`, `npm run typecheck`, `npm test`, `npm run build` — all exit `0`) and green GitHub Actions CI on `origin main`.
**Learned:** Recalculating totals server-side inside `POST /api/reports` guarantees public share URLs never trust client-submitted savings. Decoupling lead persistence from Resend delivery ensures leads stay saved even when email is unconfigured or fails upstream, and explicit allowlist serialization (`serializePublicReport`) prevents any future column additions from leaking PII into `/r/[slug]` or `/api/og/[slug]`.
**Stuck on:** Resolved Next.js 16 `cacheComponents: true` constraints (removing `export const runtime = "nodejs"` and wrapping `await params` in `<Suspense>` on `/r/[slug]`), and reran Lighthouse Mobile on `/` after an initial run hit two aborted JS chunk requests (`statusCode -1`, Perf `55`) before getting a clean Perf `87`. Remaining non-code checklist item: conduct/record real buyer interviews in `CUSTOMER_CONVERSATIONS.md` if time permits and submit via the Google Form.
**Tomorrow:** Final submission completed tonight before the 11:59 PM IST deadline; post-submission, add real buyer feedback to `CUSTOMER_CONVERSATIONS.md` and configure optional live `LLM_API_KEY` / `RESEND_API_KEY` credentials.
