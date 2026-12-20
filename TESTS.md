# Tests — Meterline LLM Cost Optimizer

> **Location:** Repository root (`/TESTS.md`)  
> **Status:** Implemented & passing (**7 test files, 37 tests** via Vitest `3.2.7`)  
> **Last synced:** 2026-12-21  
> **Companions:** `docs/TRD.md` §5, `docs/GOVERNANCE.md` §4, `PROMPTS.md`  
> **Stack:** Vitest (`npm test`), `tsc --noEmit` (`npm run typecheck`), ESLint (`npm run lint`), Next.js build (`npm run build`), GitHub Actions CI (`.github/workflows/ci.yml`).

## 1. How to Run Tests

**Prerequisites:** Node 20+, npm.

```bash
npm ci
npm run lint        # ESLint flat config
npm run typecheck   # tsc --noEmit (strict: true)
npm test            # vitest run (CI mode, 37 tests)
npm run build       # next build (Turbopack)
```

Full gate mirroring CI + build:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

CI (`.github/workflows/ci.yml`) runs on `push` to `main` and `pull_request` to `main` on Node 20 with zero required secrets: `npm ci` → `npm run lint` → `npm run typecheck` → `npm test`.

## 2. Exact Test Inventory (7 Files · 37 Tests)

Minimum requirement: **≥ 8 automated tests** (**≥ 5 cost engine** including non-double-counting proof, **≥ 2 LLM output validation**). All 37 tests run cleanly without network calls, DB, or LLM keys.

### `tests/smoke.test.ts` (1 test)
- `loads the model registry and committed discount constant` — verifies `MODELS.length >= 18` and `METERLINE_COMMITTED_DISCOUNT_PCT === 0.2`.

### `tests/data-integrity.test.ts` (6 tests)
- `includes all 6 required providers with flagship, mid-tier, and small models`
- `has unique model IDs`
- `has non-negative prices, valid sourceUrl, and non-empty checkedDate` (also checks caching/batch flag consistency and `https://` URLs)
- `resolves valid and unknown IDs via getModelById`
- `defines tier matrix and routing split for every task type` (`easyShare` in `[0, 1]`, non-empty rationale)
- `returns at least one eligible model for every taskType x qualityRequirement`

### `tests/cost-engine.test.ts` (7 tests)
- `computes exact baseline spend from hand-calculated token pricing`
- `downgrades to cheapest eligible model and respects must_stay_frontier` (`must_stay_frontier` stays flagship and suppresses routing)
- `applies prompt caching when supported and returns $0 when unsupported or 0%`
- `applies batch pricing strictly to batchablePct on supported models and $0 when unsupported` (also verifies `>100%` clamping)
- **`proves non-double-counting, post-downgrade caching, and committed discount on remaining spend`** — keystone proof verifying caching runs on `mistral-small-4` (not replaced `gpt-4o`), batch runs on post-caching remaining spend, routing runs on post-batch remaining spend, Meterline 20% runs strictly on remaining spend (not baseline), and `|currentMonthlyUsd - sum(levers) - optimizedMonthlyUsd| <= 0.01`
- `handles edge cases: 0 requests, efficient/high savings tiers, and unknown modelId` (also tests negative values throwing `CostEngineError`)
- `is deterministic and produces unique topAlternatives capped at 3`

### `tests/workload-validation.test.ts` (6 tests)
- `accepts a valid single-line and multi-line workload with optional inferredFields`
- `rejects empty workload lines array`
- `rejects negative numbers and non-integer token/request counts`
- `rejects percentages outside 0..100`
- `rejects unknown modelId and mismatched provider/modelId pair`
- `rejects more than 20 lines`

### `tests/intake-validation.test.ts` (7 tests)
- `accepts valid descriptions and trims whitespace`
- `rejects descriptions shorter than 10 chars or longer than 2000 chars`
- `parses valid raw JSON`
- `strips accidental ```json markdown fences and validates`
- `rejects malformed JSON and empty strings safely`
- `rejects hallucinated model IDs and out-of-range percentages`
- `strips delimiter breakout tags in sanitizeIntakeText` (`<user_workload>` / `</user_workload>`)

### `tests/results-format.test.ts` (4 tests)
- `formats zero, negative zero, and non-finite numbers cleanly` (`formatUsd`)
- `formats small decimals to 2 decimal places and large numbers as rounded whole dollars` (`formatUsd`)
- `handles divide-by-zero and non-finite values safely` (`formatPct`)
- `formats small and large percentages cleanly` (`formatPct`)

### `tests/security-and-reports.test.ts` (6 tests)
- `hashes deterministically for the same IP + salt and never leaks raw IP`
- `blocks requests when total spend is at/over cap or estimate would exceed cap`
- `strictly strips email, companyName, role, spendBand, and raw labels`
- `accepts valid lead submissions and rejects invalid email or filled honeypot`
- `escapes HTML special characters for email templates` (`escapeHtml`)
- `blocks oversized Content-Length headers` (`isBodyTooLarge`)

## 3. Manual Verification Checklist (Deployed URL)

- [ ] **`$5/day` LLM spend cap:** Set `DAILY_LLM_SPEND_CAP_USD=0.01` on staging, confirm `POST /api/intake` returns `429 DAILY_CAP_REACHED` with no LLM call and manual calculator stays usable. Restore to `5.00`.
- [ ] **Rate limits:** Exceed `/api/intake` (10 / 10 min), `/api/leads` (5 / 10 min), or `/api/reports` (20 / 10 min) and verify `429 RATE_LIMITED` + `Retry-After`.
- [ ] **PII stripping on `/r/[slug]` & `/api/og/[slug]`:** Confirm zero `email`, `companyName`, `role`, `spendBand`, `ip_hash`, or raw labels appear anywhere in JSON, HTML, or OG PNG; confirm `noindex, nofollow`.
- [ ] **Lighthouse mobile (deployed URL):** Run on cold load Mobile emulation for `/` and `/r/[slug]`:
  - Performance: `[TO_FILL ≥ 85]`
  - Accessibility: `[TO_FILL ≥ 90]`
  - Best Practices: `[TO_FILL ≥ 90]`
  - SEO: `[TO_FILL ≥ 90 target]`
- [ ] **Health check:** `GET /api/health` returns `200` (`db: "connected"`) after applying `src/lib/db/schema.sql`.
- [ ] **Commit-history check:** Verify distinct commit dates with `git log --pretty=format:"%ad" --date=short | sort -u | wc -l` (see honest note in `BUILD_LOG.md`).
