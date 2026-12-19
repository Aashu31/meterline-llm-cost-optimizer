# Devlog — Meterline LLM Cost Optimizer

> **Status:** Working scratchpad template. No work logged yet — every entry below is a placeholder until actually done.
>
> **Purpose:** day-to-day engineering notes for this build (Windows 11 + PowerShell + VS Code + OpenCode + GitHub `Aashu31`). Distinct from `BUILD_LOG.md` (dated daily summary checked against `git log`) and `RETRO.md` (final retrospective): the devlog holds raw setup notes, ticket tracking, debugging incidents, and pre-submit checks.
>
> **Rules:** never invent a ticket status, commit SHA, or fix. If a detail isn't known yet, leave the placeholder.

## 1. Environment & Setup Notes

**Local environment (this machine):** Windows 11 · PowerShell · VS Code · OpenCode · Git · Node 20+ · pnpm 9+ · GitHub account `Aashu31`.

**Local commands (PowerShell):**
```powershell
# from the repo root
pnpm install --frozen-lockfile     # first-time / CI-matching install
Copy-Item .env.example .env.local  # local env (never commit .env.local)
pnpm dev                          # http://localhost:3000
pnpm lint                         # ESLint
pnpm typecheck                    # tsc --noEmit
pnpm test -- --run                # Vitest, CI mode
pnpm build                        # production build
pnpm lint; pnpm typecheck; pnpm test -- --run; pnpm build   # full gate
```
Git (Conventional Commits only per `docs/GOVERNANCE.md`):
```powershell
git status
git checkout -b feat/[scope]
git add -A; git commit -m "feat(scope): [imperative summary]"
git push -u origin feat/[scope]
```
VS Code / OpenCode: open repo root in VS Code; run OpenCode in the integrated terminal; keep `.env.local` out of source control (already ignored).

**`.env` checklist (names only — zero real secrets in this file):**
| Name | Set? | Notes |
|---|---|---|
| `DATABASE_URL` | [ ] | Postgres (Neon/Supabase) connection string [VERIFY] |
| `LLM_API_KEY` | [ ] | Intake model only; manual calculator works without it |
| `RESEND_API_KEY` | [ ] | Transactional email |
| `IP_HASH_SALT` | [ ] | Long random salt for `ip_hash` |
| `LLM_DAILY_SPEND_CAP_USD` | [ ] | Default `5` |
| `APP_BASE_URL` | [ ] | e.g. `http://localhost:3000` locally |
| `RATE_LIMIT_INTAKE_PER_HOUR` | [ ] | Optional (default 10) |
| `RATE_LIMIT_LEADS_PER_HOUR` | [ ] | Optional (default 5) [VERIFY exact name] |
| `RATE_LIMIT_REPORTS_PER_HOUR` | [ ] | Optional (default 20) [VERIFY exact name] |
| Rate-limit store creds (e.g. `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) | [ ] | Only if Redis store used [VERIFY] |

**DB / Resend / Vercel verification notes:**
- [ ] DB reachable and migrations applied (`pnpm db:migrate` [VERIFY script name]) — tables: `reports`, `workload_lines`, `leads`, `api_usage_logs`, `daily_llm_spend`.
- [ ] Health check green: `Invoke-RestMethod http://localhost:3000/api/health` → `db: "connected"`; same check on the deployed URL.
- [ ] Resend: sender domain verified [VERIFY domain]; test email received; failure path returns `emailSent:false` (lead still saved).
- [ ] Vercel: all env vars set for Production/Preview; deploy succeeds; `/api/health` 200; share URL works in incognito.
- [ ] No secrets leaked: `git grep -n "sk-"`, and confirm `.env*` ignored (`git status --ignored`).

## 2. Active Work & Tickets

Track against `ML-*` tickets in `docs/TASK_BREAKDOWN.md` (ML-001 … ML-038). Branch prefixes: `feat/*`, `fix/*`, `docs/*`, `chore/*`.

| Ticket | Title | Branch | Commit SHA | Status | Blocker |
|---|---|---|---|---|---|
| ML-0XX | [TICKET_TITLE] | feat/[scope] | [SHA] | [TODO / IN_PROGRESS / BLOCKED / DONE] | [BLOCKER_OR_NONE] |
| ML-0XX | [TICKET_TITLE] | [BRANCH] | [SHA] | [STATUS] | [BLOCKER] |

**In progress now:** [FILL_IN]
**Next up:** [FILL_IN]
**Blockers:** [FILL_IN_OR_NONE]

## 3. Debugging & Incident Log

Copy this block per incident (newest first):

### [YYYY-MM-DD] [SHORT TITLE]
- **Symptom:** [FILL_IN]
- **Suspected Cause:** [FILL_IN]
- **Reproduction:** [FILL_IN — exact steps / command]
- **Fix:** [FILL_IN]
- **Regression Test:** [FILL_IN — test name/file added, or why not testable]

### [YYYY-MM-DD] [SHORT TITLE]
- **Symptom:** [FILL_IN]
- **Suspected Cause:** [FILL_IN]
- **Reproduction:** [FILL_IN]
- **Fix:** [FILL_IN]
- **Regression Test:** [FILL_IN]

## 4. Release & Submission Checks

Pre-submit (all must be checked on the final commit):
- [ ] CI green on `main`: `.github/workflows/ci.yml` passing (lint, typecheck, test, build). Check Actions tab or `gh run list --workflow ci.yml`.
- [ ] Local gate green: `pnpm lint; pnpm typecheck; pnpm test -- --run; pnpm build`.
- [ ] Lighthouse **mobile** on deployed URL: Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90 (record scores + report links in `TESTS.md`/`README.md`).
- [ ] Exact root filenames present: `README.md`, `ARCHITECTURE.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `TESTS.md`, `BUILD_LOG.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md`, `CUSTOMER_CONVERSATIONS.md`, `RETRO.md`, `DEVLOG.md` (working doc), `.github/workflows/ci.yml`, `.env.example`.
- [ ] `BUILD_LOG.md` has 6 dated entries matching real work; `git log --pretty=format:"%ad" --date=short | sort -u | wc -l` ≥ 5.
- [ ] Deployed URL live and end-to-end flow works (intake → results → capture → share); `/r/[slug]` shows no PII.
- [ ] README `[DEPLOYED_URL]`, `[DEMO_VIDEO_URL]`, `[SCREENSHOT_*]` replaced (or intentionally left with note).
- [ ] No secrets in repo/history; `.env.example` names only.
- [ ] Google Form submitted before **11:59 PM IST** (Day 6) [VERIFY exact date].
