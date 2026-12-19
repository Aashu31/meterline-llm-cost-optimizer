# Task Breakdown — Meterline LLM Cost Optimizer

> **Status:** Draft (execution-ready)  
> **Last updated:** 2026-12-20  
> **Companions:** all docs in `docs/`  
> **Deadline:** 11:59 PM IST, Day 6 (**[VERIFY]** exact calendar date).  
> **Rule:** No Bonus/Post-MVP work before MVP + tests + CI + deploy are green.

## 1. Granular Ticket List (`ML-001` onward)

### Day 1 — Foundation / Engine

| Ticket ID | Title | Owner/Agent role | Deliverable / Files touched | Dependencies | Acceptance Criteria | Verification command |
|---|---|---|---|---|---|---|
| ML-001 | Repo scaffold (Next.js + TS + Tailwind + pnpm) | Frontend/Platform Eng | `package.json`, `pnpm-lock.yaml`, `next.config.*`, `tailwind.config.*`, `tsconfig.json`, `src/app/*`, `.env.example`, `.gitignore` | None | App runs locally; no secrets committed; TS strict enabled | `pnpm install && pnpm dev` / `pnpm build` |
| ML-002 | CI workflow | DevOps/Platform Eng | `.github/workflows/ci.yml` | ML-001 | CI runs lint/typecheck/test/build on push+PR | `pnpm lint && pnpm typecheck && pnpm test -- --run && pnpm build` |
| ML-003 | DB schema + migration | Backend/DB Eng | `src/lib/db/*`, migration files, `drizzle.config.*`/Prisma schema | ML-001 | Tables match `docs/DATABASE_SCHEMA.md`; migration applies cleanly | `pnpm db:migrate` (project script) + `pnpm typecheck` |
| ML-004 | Pricing config + source docs | Data/Backend Eng | `src/lib/engine/pricing.ts`, `PRICING_SOURCES.md`, `MODEL_TIERS.md` | ML-001 | 6+ providers, flagship/mid/small tiers; each rate has source URL/date or `[VERIFY]` | `pnpm test -- --run` (schema tests) |
| ML-005 | Deterministic cost engine | Backend Eng | `src/lib/engine/types.ts`, `src/lib/engine/calculate.ts` | ML-004 | Fixed lever order; no double-counting; pure/deterministic; handles edge cases | `pnpm test -- --run src/lib/engine` |
| ML-006 | Engine tests (min 5) | QA/Backend Eng | `src/lib/engine/calculate.test.ts` | ML-005 | ≥5 tests incl. non-double-counting proof, determinism, routing split, caching+batch, edge cases | `pnpm test -- --run` |
| ML-007 | Day 1 build log + commit hygiene | Document Manager | `BUILD_LOG.md` | ML-001..006 | Day 1 entry recorded; Conventional Commit used | `git log --oneline -n 5` |

### Day 2 — Intake & AI

| Ticket ID | Title | Owner/Agent role | Deliverable / Files touched | Dependencies | Acceptance Criteria | Verification command |
|---|---|---|---|---|---|---|
| ML-008 | Workload form UI (multi-line) | Frontend Eng | `src/components/*workload*`, `src/app/page.tsx` | ML-001, ML-004 | Add/remove/duplicate lines; 6+ providers; fields per PRD; inline validation | `pnpm lint && pnpm typecheck && pnpm build` |
| ML-009 | localStorage persistence | Frontend Eng | `src/lib/storage/*`, form components | ML-008 | Draft auto-saves/restores/clears; versioned key `meterline:workload:v1` | Manual: refresh restores; `pnpm test -- --run` (if unit tested) |
| ML-010 | Intake Zod schemas + parser | Backend Eng | `src/lib/intake/schema.ts`, `src/lib/intake/parse.ts` | ML-004 | Strict schema; inferredFields preserved; invalid JSON rejected | `pnpm test -- --run src/lib/intake` |
| ML-011 | `POST /api/intake` route | Backend Eng | `src/app/api/intake/route.ts`, `src/lib/rate-limit/*`, `src/lib/llm/*` | ML-003, ML-010 | 4k char cap, 10s timeout, rate limit, $5/day pre-check, structured output, safe errors | `pnpm test -- --run` + API smoke test |
| ML-012 | AI intake UI + fallback states | Frontend Eng | intake panel components | ML-008, ML-011 | Inferred badges, edit-before-calc, non-blocking fallback on 422/429/503/timeout; text preserved | Manual UX test; `pnpm build` |
| ML-013 | LLM validation tests (min 2) | QA/Backend Eng | `src/lib/intake/parse.test.ts` | ML-010 | ≥2 tests: valid AI JSON passes; invalid/malformed output rejected safely | `pnpm test -- --run` |
| ML-014 | `PROMPTS.md` + Day 2 log | Document Manager | `PROMPTS.md`, `BUILD_LOG.md` | ML-011 | Prompt, schema, safety/fallback documented | `git log --oneline -n 10` |

### Day 3 — Results & UX

| Ticket ID | Title | Owner/Agent role | Deliverable / Files touched | Dependencies | Acceptance Criteria | Verification command |
|---|---|---|---|---|---|---|
| ML-015 | Results KPI + breakdown UI | Frontend Eng | results components | ML-005, ML-008 | KPIs, per-line table/cards, assumptions accordion; totals reconcile | `pnpm test -- --run && pnpm build` |
| ML-016 | Lever contribution chart | Frontend Eng | chart component | ML-015 | Shows downgrade/routing/caching/batch/Meterline 20%; sums to total; mobile-readable | `pnpm build` + manual visual check |
| ML-017 | Top-3 model comparison | Frontend Eng / Backend Eng | comparison component + engine output | ML-005 | Current + 2 alternatives; estimate labels; tradeoff notes | `pnpm test -- --run` |
| ML-018 | Conditional CTA states | Frontend/PM Eng | CTA components | ML-015 | >$1000 Meterline CTA; $50–$1000 soft capture; <$50 honest already-efficient | Manual scenario checks |
| ML-019 | A11y/UX pass (results/intake) | Frontend Eng | components/styles | ML-012, ML-015 | Labels, focus, aria-live, keyboard, contrast basics | `pnpm lint && pnpm build` + Lighthouse/axe smoke |
| ML-020 | Day 3 log | Document Manager | `BUILD_LOG.md` | ML-015..019 | Day entry recorded | `git log --oneline -n 10` |

### Day 4 — Persistence, Lead, Share, Safety

| Ticket ID | Title | Owner/Agent role | Deliverable / Files touched | Dependencies | Acceptance Criteria | Verification command |
|---|---|---|---|---|---|---|
| ML-021 | `POST /api/reports` (calc+persist+slug) | Backend Eng | `src/app/api/reports/route.ts`, DB queries | ML-003, ML-005 | Validates input, runs deterministic engine server-side, stores report+lines, returns slug | `pnpm test -- --run` + API smoke |
| ML-022 | `GET /api/reports/[slug]` public snapshot | Backend Eng | `src/app/api/reports/[slug]/route.ts` | ML-021 | Allowlisted PII-free projection; 404 on missing | API smoke + code review |
| ML-023 | `POST /api/leads` + Resend email | Backend Eng | `src/app/api/leads/route.ts`, `src/lib/email/*` | ML-021 | Lead saved; Resend attempted; email failure returns `emailSent:false` not 500 | `pnpm test -- --run` + API smoke |
| ML-024 | Rate limiting + cap enforcement | Backend/Security Eng | `src/lib/rate-limit/*`, intake/reports/leads routes, `daily_llm_spend` logic | ML-003, ML-011 | Per-IP limits enforced; atomic $5/day cap blocks LLM call with 429 `AI_DAILY_CAP_REACHED` | Unit tests + manual 429 check |
| ML-025 | Public share page `/r/[slug]` + OG | Frontend/Backend Eng | `src/app/r/[slug]/page.tsx`, `src/app/api/og/[slug]/route.ts` or OG route | ML-022 | Share renders snapshot; OG 1200×630 shows savings; no PII; noindex | Manual incognito + OG validator |
| ML-026 | Security hardening pass | Security Eng | headers, validation, logging | ML-021..025 | No secrets client-side; hashed IP only; no PII in logs; strict Zod | `pnpm build` + grep/audit checks |
| ML-027 | Day 4 log | Document Manager | `BUILD_LOG.md` | ML-021..026 | Day entry recorded | `git log --oneline -n 10` |

### Day 5 — Quality, Docs, Interviews

| Ticket ID | Title | Owner/Agent role | Deliverable / Files touched | Dependencies | Acceptance Criteria | Verification command |
|---|---|---|---|---|---|---|
| ML-028 | Lighthouse mobile tuning | Frontend/Perf Eng | UI/components/assets | ML-025 | Mobile Lighthouse: Perf ≥85, A11y ≥90, BP ≥90 | Lighthouse report (record URL) |
| ML-029 | Accessibility audit fixes | Frontend Eng | components/styles | ML-028 | Keyboard/focus/labels/contrast/ARIA issues resolved | Lighthouse + manual keyboard pass |
| ML-030 | Root engineering docs | Document Manager | `ARCHITECTURE.md`, `TESTS.md`, `README.md` | ML-028 | Accurate to actual files/commands/endpoints; includes run/test/deploy | `pnpm test -- --run` (docs commands valid) |
| ML-031 | Real customer interview outreach/start | Founder/PM | `CUSTOMER_CONVERSATIONS.md` (real entries only) | ML-025 | Real outreach/conversations logged; no fabrication | Manual review |
| ML-032 | Deploy + env setup | DevOps Eng | Vercel project, env vars, DB migration | ML-021..026 | Live URL works end-to-end; `/api/health` green | `curl https://<domain>/api/health` |
| ML-033 | Day 5 log | Document Manager | `BUILD_LOG.md` | ML-028..032 | Day entry recorded | `git log --oneline -n 10` |

### Day 6 — Entrepreneurial Docs & Submission

| Ticket ID | Title | Owner/Agent role | Deliverable / Files touched | Dependencies | Acceptance Criteria | Verification command |
|---|---|---|---|---|---|---|
| ML-034 | GTM + landing copy | PM/Marketing | `GTM.md`, `LANDING_COPY.md` | ML-025 | Consistent with MVP, no fake claims; CTA/ICP clear | Manual review |
| ML-035 | Unit economics + metrics | PM/Analytics | `UNIT_ECONOMICS.md`, `METRICS.md` | ML-025 | Assumptions explicit; formulas reproducible; no invented customer data | Manual review |
| ML-036 | Customer conversations + retro | Founder/PM + Team | `CUSTOMER_CONVERSATIONS.md`, `RETRO.md` | ML-031 | Real interviews/logs only; retro honest about tradeoffs | Manual review |
| ML-037 | Final QA + submission gate | QA/Document Manager | `BUILD_LOG.md`, all root files | all | All gates pass (see §2) | See checklist commands |
| ML-038 | Submit Google Form | Founder/PM | Submission record | ML-037 | Submitted before 11:59 PM IST with URL + repo | Manual confirmation |

## 2. Submission Gate Checklist

### Required repo-root files (exact names)
- [ ] `README.md`
- [ ] `ARCHITECTURE.md`
- [ ] `PRICING_SOURCES.md`
- [ ] `MODEL_TIERS.md`
- [ ] `PROMPTS.md`
- [ ] `TESTS.md`
- [ ] `BUILD_LOG.md`
- [ ] `GTM.md`
- [ ] `UNIT_ECONOMICS.md`
- [ ] `LANDING_COPY.md`
- [ ] `METRICS.md`
- [ ] `CUSTOMER_CONVERSATIONS.md`
- [ ] `RETRO.md`
- [ ] `.github/workflows/ci.yml`
- [ ] `.env.example` (no secrets)

### Product / quality gates
- [ ] Live deployed URL reachable and works end-to-end (landing → intake → results → capture/share).
- [ ] `GET /api/health` returns 200 on deployed env.
- [ ] Public `/r/[slug]` works in incognito; no PII in payload/source.
- [ ] Lighthouse mobile: Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90.
- [ ] ≥ 8 automated tests pass (≥ 5 engine incl. non-double-counting, ≥ 2 LLM validation).
- [ ] CI green on `main`.
- [ ] Commits on ≥ 5 distinct calendar days.

### Verification commands
```bash
# distinct commit days (must be >= 5)
git log --pretty=format:"%ad" --date=short | sort -u | wc -l

# local quality gate
pnpm lint && pnpm typecheck && pnpm test -- --run && pnpm build

# health check (after deploy)
curl -i https://<DEPLOYED_DOMAIN>/api/health
```

### Google Form readiness
- [ ] Public GitHub repo URL
- [ ] Live deployed URL
- [ ] README clear (setup, env vars, tests, deploy)
- [ ] CI badge/link green
- [ ] BUILD_LOG shows real 5+ day progression
- [ ] Submission completed before **11:59 PM IST** (Day 6) **[VERIFY exact date]**
