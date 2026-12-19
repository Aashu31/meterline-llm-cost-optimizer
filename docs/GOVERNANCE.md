# Governance — Meterline LLM Cost Optimizer

> **Status:** Draft (enforceable)  
> **Last updated:** 2026-12-20  
> **Companions:** `docs/PRD.md`, `docs/TRD.md`, `docs/UI_UX_DESIGN.md`, `docs/FLOW_STRUCTURE.md`, `docs/DATABASE_SCHEMA.md`, `docs/BACKEND_SCHEMA.md`, `docs/AUTH_AND_AUDIT.md`  
> **Scope:** MVP delivery discipline for the Meterline take-home. This doc is binding for commits, PRs, CI, data handling, and scope control.

## 1. Git Hygiene & Commit Standards

### 1.1 Conventional Commits (required)
All commits must use Conventional Commits:

| Type | Use for |
|---|---|
| `feat:` | New user-facing feature or endpoint |
| `fix:` | Bug fix |
| `docs:` | Documentation only |
| `refactor:` | Internal restructure, no behavior change |
| `test:` | Tests added/updated |
| `chore:` | Tooling, config, deps, CI, scaffolding |

**Format:** `type(scope?): short imperative summary`  
Examples: `feat(engine): add deterministic lever pipeline`, `test(intake): cover invalid LLM JSON fallback`, `docs: add PRD and TRD`.

### 1.2 Banned messages / practices
- **Banned commit messages:** `wip`, `update`, `fixes`, `changes`, `temp`, `misc`, or any vague equivalent. Rewrite before push.
- **Banned practices:** dumping unrelated work into one commit; committing secrets; committing generated junk; force-pushing `main`; merging red CI.
- **Commit granularity:** one logical change per commit; docs/tests included with the change they support when practical.

### 1.3 Branch / PR flow on `main`
- `main` is the release branch and must stay green.
- Work on short-lived branches: `feat/*`, `fix/*`, `docs/*`, `chore/*`.
- Open PR to `main` (or merge via reviewed PR flow). No direct unreviewed pushes except initial repo bootstrap if unavoidable. **[VERIFY]** team preference.
- PR must include: what changed, how verified (commands), screenshots for UI changes, and note any `[VERIFY]` items touched.
- Squash-merge allowed only if final commit message follows Conventional Commits and day/author history remains truthful.

### 1.4 Commit-history requirement (5+ distinct calendar days)
- **Requirement:** commits on **≥ 5 distinct calendar days** (local/author date as recorded in git).
- **Verification command (must pass before submission):**
  ```bash
  git log --pretty=format:"%ad" --date=short | sort -u | wc -l
  ```
  Expected result: `>= 5`.
- **Daily evidence:** maintain `BUILD_LOG.md` with what shipped each day; commits must align with the log.
- Do not backdate commits to fabricate history.

## 2. AI-vs-Deterministic Boundary Rules

### 2.1 Hard boundary (non-negotiable)
| Area | Allowed mechanism | Forbidden |
|---|---|---|
| Plain-English workload intake (`POST /api/intake`) | LLM parses text into structured JSON; output validated by strict Zod schema; inferred fields flagged | Trusting raw LLM output without schema validation |
| Cost math / totals / savings | Pure deterministic TypeScript engine (shared lib) | LLM-generated numbers, “estimated by AI” math |
| Lever ordering & application | Fixed deterministic order: downgrade → routing split → prompt caching → batch pricing → Meterline 20% committed discount | Reordering by prompt, probabilistic lever selection |
| Recommendations / top-3 comparison | Deterministic selection from pricing config + engine rules | LLM-chosen recommendations |
| Fallback when AI fails | Manual form remains fully usable; no block | Blocking calculator on AI outage/cap/invalid JSON |

### 2.2 Intake safety rules
- LLM is used **only** for intake extraction.
- Server-side only; 10s timeout; 4,000-char max; $5/day cap; no LLM call when cap hit.
- User text is untrusted input (delimited; ignore instructions inside text).
- Invalid/non-schema JSON => `422 AI_SCHEMA_INVALID` and UI falls back to manual form.
- Every AI-inferred field is marked and user-editable before calculation.

## 3. Secrets, Pricing & Data Integrity Rules

### 3.1 Secrets / dependencies
- **Zero secrets in repo or client bundle.** No API keys, DB URLs, salts, or tokens in source, commits, or `NEXT_PUBLIC_*`.
- `.env*` ignored; commit `.env.example` with names only.
- **No private/closed-source dependencies** required to run/build/test the MVP. Use public npm packages only.
- Server-only env vars: `DATABASE_URL`, `RESEND_API_KEY`, `LLM_API_KEY`, `IP_HASH_SALT`, `LLM_DAILY_SPEND_CAP_USD`, rate-limit store creds.

### 3.2 Pricing & model data integrity
- All pricing/model rates live in a versioned checked-in config (`src/lib/engine/pricing.ts` or `.json`).
- Every priced model entry must include: provider, model ID, tier, input/output/cached/batch rates (or `null`), `sourceUrl`, `lastVerifiedAt`.
- **`PRICING_SOURCES.md` (repo root):** official pricing URLs + checked dates for every provider/model used. No unsourced numbers.
- **`MODEL_TIERS.md` (repo root):** public benchmark/context notes for tier classification; cite public sources; no invented benchmarks.
- If a rate cannot be verified, mark `[VERIFY]` and do not ship as verified.

### 3.3 Research / claims integrity
- **Strict prohibition:** no fabricated customer interviews, no fake quotes, no invented company names/logos, no fake usage data.
- `CUSTOMER_CONVERSATIONS.md` must contain only real conversations or clearly labeled hypothetical outreach templates (never presented as completed interviews).
- Savings claims are estimates based on user inputs and checked pricing; UI copy uses “could save / estimate”.

## 4. CI & Quality Gates

### 4.1 CI (`.github/workflows/ci.yml`) — required
CI must run on push to `main` and on pull requests. Required green checks before merge:
```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test -- --run
pnpm build
```

### 4.2 Test gates
- **≥ 8 automated tests total.**
- **≥ 5 cost-engine tests**, including a **non-double-counting proof** (lever deltas sum to `baseline - optimized`, within ±$0.01).
- **≥ 2 LLM output validation tests** (valid schema passes; invalid/malformed output rejected safely).
- Tests run in CI; no skipped required tests on main.

### 4.3 Lighthouse mobile thresholds (deployed URL)
| Category | Minimum |
|---|---:|
| Performance | ≥ 85 |
| Accessibility | ≥ 90 |
| Best Practices | ≥ 90 |
| SEO | ≥ 90 target (non-blocking unless shareability affected) |

Run on mobile emulation, cold load, deployed URL. Record report links in `TESTS.md`/`README.md`. **[VERIFY]** final deployed URL.

### 4.4 Security / release gates
- No client-side secrets.
- Rate limits and $5/day cap enforced.
- Public share payload contains no PII.
- `GET /api/health` returns 200 when DB connected.
- All MVP FR-1..FR-6 pass acceptance criteria in `docs/PRD.md`.

## 5. Definition of Ready / Done

**Ready:** requirement traced to PRD/TRD; contract clear; no unresolved blocking `[VERIFY]` for the specific slice (or explicitly stubbed).

**Done:** code + tests + docs updated; CI green; no secret/PII leak; `PROJECT_STATE.md`/`TEAM_MEMORY.md` updated; acceptance criteria met.
