# Devlog — Meterline LLM Cost Optimizer

> **Location:** Repository root (`/DEVLOG.md`)  
> **Last synced:** 2026-12-21  
> **Purpose:** Engineering scratchpad for environment setup, completed phase commits, real debugging incidents, and remaining pre-submission checks. Distinct from `BUILD_LOG.md` (daily summary) and `RETRO.md` (final retrospective).

## 1. Environment & Setup Notes

**Local environment:** Windows 11 · PowerShell · Node `v26.13.0` (local) / Node `20` (GitHub Actions CI) · `npm` · GitHub account `Aashu31`.

**Local commands (PowerShell):**
```powershell
npm ci
Copy-Item .env.example .env.local  # never commit .env.local
npm run dev                        # http://localhost:3000
npm run lint                       # eslint
npm run typecheck                  # tsc --noEmit
npm test                           # vitest run (37 tests / 7 files)
npm run build                      # next build (Turbopack)
```

**`.env` checklist (names only — zero real secrets):**
| Name | Purpose | Required For |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | Save/share reports, leads, rate limits, `$5/day` cap |
| `LLM_API_KEY` | OpenAI-compatible API key | `POST /api/intake` (`503 AI_DISABLED` if unset) |
| `LLM_BASE_URL` | OpenAI-compatible base URL | Optional (default `https://api.openai.com/v1`) |
| `LLM_MODEL` | Intake model ID | Optional (default `gpt-4o-mini`) |
| `RESEND_API_KEY` | Resend transactional email key | Sending report emails (leads still save if unset) |
| `IP_HASH_SALT` | Random secret salt for SHA-256 `ip_hash` | Recommended in production |
| `DAILY_LLM_SPEND_CAP_USD` | Hard UTC-day spend cap | Optional (default `5.00`) |
| `NEXT_PUBLIC_APP_URL` | Canonical public `http(s)://` URL | Recommended in production |

## 2. Completed Phases & Real Commit History

| Phase / Work | Commit SHA | Date | Status | Notes |
|---|---|---|---|---|
| Docs & initial repo setup | `38368c9`..`8349cf7` | 2026-12-20 | DONE | Specs, templates, GitHub remote connected |
| Phase 1: Scaffold, CI, types, pricing registry | `abd8d08` | 2026-12-21 | DONE | `src/app/`, `.github/workflows/ci.yml`, 18 models, `tiers.ts`, 7 tests |
| Phase 2: Deterministic cost engine & tests | `9af1abf` | 2026-12-21 | DONE | Sequential non-double-counting engine, 14 tests total |
| Phase 3: Workload form, AI intake & results UI | `44f9e79` | 2026-12-21 | DONE | Zod schemas, `localStorage`, `POST /api/intake`, results dashboard, 31 tests |
| Phase 4: DB, lead capture, spend cap & OG share | `f3294f3` | 2026-12-21 | DONE | `pg` schema, rate limits, `$5/day` cap, Resend, `/r/[slug]`, `/api/og/[slug]`, 35 tests |
| Phase 5: Security headers, a11y & doc sync | `f09ff1b` | 2026-12-21 | DONE | Security headers, a11y fixes, synced `TESTS.md`, `ARCHITECTURE.md`, `README.md` |
| Modern README upgrades | `cb07377`, `2d56aa0` | 2026-12-21 | DONE | Complete reviewer-ready README |
| Security hardening & dependency audit | `ba927c5` | 2026-12-21 | DONE | CSP, `Permissions-Policy`, `escapeHtml`, `413` caps, `/api/reports` rate limit, 37 tests |

## 3. Debugging & Incident Log (Real Incidents)

### 2026-12-21 — `vitest@5.1.2` missing `vite` & Node 20 incompatibility
- **Symptom:** `npm test` threw `ERR_MODULE_NOT_FOUND: Cannot find package 'vite'`.
- **Root Cause:** `vitest@5.1.2` required `vite` as a non-optional peer and `node >= 22.12`, incompatible with Node 20 CI.
- **Fix:** Uninstalled `vitest` from `dependencies` and installed `vitest@^3.2.7` in `devDependencies`.
- **Verification:** `npm test` passes (7 files / 37 tests in ~1.2–1.6s).

### 2026-12-21 — Untracked broken root draft `workload-validation-schema.ts`
- **Symptom:** `eslint`, `tsc --noEmit`, and `next build` failed on line 40 syntax error.
- **Fix:** Deleted the untracked leftover draft after user confirmation and implemented clean `src/lib/validation/workload.ts`.

### 2026-12-21 — React 19 `react-hooks/set-state-in-effect` & Next 16 `cacheComponents`
- **Symptom:** ESLint flagged synchronous `setState` inside `useEffect` in `useWorkloadPersistence.ts`; `next build` rejected `export const runtime = "nodejs"` in `src/app/api/intake/route.ts` and `await params` outside `<Suspense>` in `src/app/r/[slug]/page.tsx`.
- **Fix:** Deferred `localStorage` hydration via cancellable `setTimeout(..., 0)`, removed `runtime = "nodejs"`, and moved `await params` inside `<SharedReportContent>` wrapped in `<Suspense>`.

### 2026-12-21 — GitHub push rejected on `.github/workflows/ci.yml`
- **Symptom:** `refusing to allow an OAuth App to create or update workflow .github/workflows/ci.yml without workflow scope`.
- **Fix:** User ran `gh auth refresh -h github.com -s workflow`; subsequent push succeeded cleanly.

## 4. Remaining Human Pre-Submission Checks

- [ ] Provision Postgres (Neon/Supabase), run `src/lib/db/schema.sql`, configure Vercel env vars from `.env.example`, and verify `GET /api/health` returns `200`.
- [ ] Run Lighthouse Mobile on deployed `/` and `/r/[slug]` (Perf ≥ 85, A11y ≥ 90, Best Practices ≥ 90) and record scores in `TESTS.md`.
- [ ] Capture real screenshots + demo video link and replace placeholders in `README.md`.
- [ ] Conduct and log 3 real buyer interviews in `CUSTOMER_CONVERSATIONS.md`.
- [ ] Manually spot-check live pricing pages and clear `[RE-VERIFY LIVE PAGE]` tags in `PRICING_SOURCES.md`.
- [ ] Confirm final submission deadline and note actual wall-clock hours in `BUILD_LOG.md`.
