# Tests — Meterline LLM Cost Optimizer

> **Location:** Repository root (`/TESTS.md`)  
> **Status:** Implemented & passing (**7 test files, 35 tests** via Vitest `3.2.7`)  
> **Last synced:** 2026-12-21  
> **Companions:** `docs/TRD.md` §5, `docs/GOVERNANCE.md` §4, `PROMPTS.md`  
> **Stack:** Vitest (`npm test`), `tsc --noEmit` (`npm run typecheck`), ESLint (`npm run lint`), Next.js build (`npm run build`), GitHub Actions CI (`.github/workflows/ci.yml`).

## 1. How to Run Tests

**Prerequisites:** Node 20+, npm. One-time install (also run by CI):

```bash
npm ci
```

| Goal | Command | Notes |
|---|---|---|
| Run all unit tests (CI mode) | `npm test` | Runs `vitest run` across `tests/**/*.test.ts` and `src/**/*.test.ts` |
| Run one test file | `npx vitest run tests/cost-engine.test.ts` | Fast single-file verification |
| Lint | `npm run lint` | Runs `eslint` (Next 16 flat config) |
| Typecheck | `npm run typecheck` | Runs `tsc --noEmit` (`strict: true`) |
| Production build | `npm run build` | Runs `next build` (Turbopack) |
| **Full local gate (mirrors CI)** | `npm run lint && npm run typecheck && npm test && npm run build` | Must exit `0` before pushing to `main` |

### CI (`.github/workflows/ci.yml`)

Runs on `push` to `main` and `pull_request` to `main` on Node 20 with zero required secrets: `npm ci` → `npm run lint` → `npm run typecheck` → `npm test`.

## 2. Implemented Test Suite (35 Tests Across 7 Files)

Minimum requirement: **≥ 8 automated tests** (**≥ 5 cost engine** including non-double-counting proof, **≥ 2 LLM output validation**).

| File | Tests | What It Verifies |
|---|---:|---|
| `tests/smoke.test.ts` | 1 | Loads `MODELS` (≥ 18 entries) and verifies `METERLINE_COMMITTED_DISCOUNT_PCT === 0.2`. |
| `tests/data-integrity.test.ts` | 6 | All 6 providers have flagship/mid-tier/small models; unique model IDs; non-negative prices, valid `https://` `sourceUrl`, ISO `checkedDate`, caching/batch consistency; `getModelById` valid & unknown IDs; `MODEL_TASK_TIERS` & `ROUTING_SPLIT_ASSUMPTIONS` cover all 6 task types (`0–1` share); every `taskType × qualityRequirement` returns ≥ 1 eligible model. |
| `tests/cost-engine.test.ts` | 7 | **1.** Exact baseline token pricing math. **2.** Model downgrade respects `taskType`/`qualityRequirement` (`must_stay_frontier` stays flagship and suppresses routing). **3.** Prompt caching applies on supported models and returns `$0` when unsupported or `0%`. **4.** Batch pricing applies strictly to `batchablePct` (and clamps `> 100%`). **5.** **Non-double-counting proof:** verifies caching runs on the post-downgrade model (`mistral-small-4`, not `gpt-4o`), batch runs on remaining post-caching cost, routing runs on remaining cost, Meterline 20% runs strictly on remaining spend, and `|current - sum(levers) - optimized| <= 0.01`. **6.** Edge cases: `0` requests (`$0`, no `NaN`), `< $50/mo` → `"efficient"`, `> $1,000/mo` → `"high"`, unknown `modelId` & negative inputs throw typed `CostEngineError`. **7.** Determinism & unique `topAlternatives` capped at 3. |
| `tests/workload-validation.test.ts` | 6 | Valid single/multi-line `workloadFormSchema` (incl. `inferredFields`); rejects empty array, negative/non-integer counts, percentages outside `0–100`, unknown `modelId`, mismatched `provider`/`modelId`, and `> 20` lines. |
| `tests/intake-validation.test.ts` | 7 | `intakeRequestSchema` trims valid text and rejects `< 10` or `> 2000` chars; `parseAndValidateIntakeJson` parses valid JSON, strips ```` ```json ```` markdown fences, rejects empty/malformed JSON, rejects hallucinated model IDs and out-of-range percentages; `sanitizeIntakeText` strips `<user_workload>` / `</user_workload>` delimiter breakouts. |
| `tests/results-format.test.ts` | 4 | `formatUsd` handles `0`, `-0`, `NaN`, `Infinity`, decimals, and large values; `formatPct` handles divide-by-zero, negative denominator, `NaN`, small decimals, and rounding. |
| `tests/security-and-reports.test.ts` | 4 | `hashClientIp` is deterministic for IP+salt, 64-char hex, differs by salt, never contains raw IP; `isDailySpendCapExceeded` blocks at/over cap and when estimate would exceed cap; `serializePublicReport` strictly strips `email`, `companyName`, `role`, `spendBand`, `ip_hash`, and raw free-text labels; `leadCaptureSchema` accepts valid input and rejects invalid emails or filled honeypot `website`. |

## 3. Manual Verification Checklist (Pre-Submission on Live URL)

- [ ] **Daily `$5/day` spend cap:** Temporarily set `DAILY_LLM_SPEND_CAP_USD=0.01` on staging, confirm `POST /api/intake` returns `429 DAILY_CAP_REACHED` with no LLM call and manual form still works. Restore to `5.00`.
- [ ] **Rate limits:** Exceed `POST /api/intake` (10 / 10 min) or `POST /api/leads` (5 / 10 min) and verify `429 RATE_LIMITED` + `Retry-After`.
- [ ] **PII stripping on `/r/[slug]` & `/api/og/[slug]`:** Create a report + lead with a test email/company/role, inspect `GET /api/reports/[slug]`, page HTML, and OG PNG — confirm zero PII appears and `X-Robots-Tag` / `robots: noindex, nofollow` is set.
- [ ] **Lighthouse mobile (deployed URL):** Run Chrome DevTools Lighthouse on Mobile emulation (cold load) for `/` and `/r/[slug]`:
  - Performance: `[TO_FILL ≥ 85]`
  - Accessibility: `[TO_FILL ≥ 90]`
  - Best Practices: `[TO_FILL ≥ 90]`
  - SEO: `[TO_FILL ≥ 90 target]`
- [ ] **Health check:** `GET /api/health` returns `200` (`db: "connected"`) once Postgres is provisioned and `src/lib/db/schema.sql` has been applied.
- [ ] **Commit history:** Run `git log --pretty=format:"%ad" --date=short | sort -u | wc -l` and verify before final submission.
