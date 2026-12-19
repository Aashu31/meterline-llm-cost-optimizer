# Tests — Meterline LLM Cost Optimizer

> **Location:** Repository root (`/TESTS.md`)  
> **Status:** Draft — **planned suite, not yet implemented** (no `src/` on disk at authoring time; paths per `docs/TRD.md` §6)  
> **Companions:** `docs/TRD.md` §5, `docs/BACKEND_SCHEMA.md`, `docs/GOVERNANCE.md` §4, `PROMPTS.md`  
> **Stack:** Vitest (unit), `tsc --noEmit` (type-check), ESLint (lint), GitHub Actions CI.  
> **Test data rule:** engine/LLM unit tests use **synthetic fixture pricing injected in-test** — never live provider rates. Live rates are verified separately in `PRICING_SOURCES.md` and copied into `pricing.ts`.

## 1. How to Run Tests

**Prerequisites:** Node 20+, pnpm 9+. One-time install (also run by CI):

```bash
pnpm install --frozen-lockfile
```

| Goal | Command | Notes |
|---|---|---|
| Run all unit tests (once, CI mode) | `pnpm test -- --run` | Required gate. Vitest, no watch. |
| Watch mode (local dev) | `pnpm test` | Vitest watch; reruns affected files on change. |
| Run one test file | `pnpm test -- --run src/lib/engine/calculate.test.ts` | Append `src/lib/intake/parse.test.ts` for intake tests. |
| Run tests matching a name | `pnpm test -- --run -t "non-double-counting"` | Vitest `-t` name filter. |
| Lint | `pnpm lint` | Required gate. |
| Type-check | `pnpm typecheck` | `tsc --noEmit`. Required gate. |
| Production build | `pnpm build` | Required gate (catches integration/import errors). |
| **Full local gate (mirrors CI)** | `pnpm lint && pnpm typecheck && pnpm test -- --run && pnpm build` | Run before every PR/push to `main`. |

Required `package.json` scripts (per `docs/TRD.md` §5.2): `lint`, `typecheck`, `test` (Vitest), `build`.

### CI (`.github/workflows/ci.yml`)

CI runs on push to `main` and on pull requests. All steps must be green before merge (GOVERNANCE §4.1):

```yaml
name: CI
on:
  push:
    branches: ["main"]
  pull_request:
jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test -- --run
      - run: pnpm build
```

## 2. Test Suite Inventory (Minimum 8 Tests)

**Minimum met by this inventory:** 8 engine tests (E1–E8, including all 6 mandated scenarios + TRD determinism/routing) + 2 LLM validation tests (L1–L2) = **10 required**, plus 2 recommended (R1–R2). Required tests must never be skipped on `main`.

| ID | File name | Test name / description | What it covers / assertion | Status |
|---|---|---|---|---|
| E1 | `src/lib/engine/calculate.test.ts` | Baseline current monthly spend calculation | Single line, no levers eligible: `baseline = requests × (avgInputTokens×inputRate + avgOutputTokens×outputRate)/1M`; assert `baselineMonthlyUsd` equals hand-computed fixture total to $0.01 | Required |
| E2 | `src/lib/engine/calculate.test.ts` | Model downgrade recommendation respecting task type & quality tier | `qualityTier: high` (`must stay frontier`) ⇒ no downgrade; `balanced` chat at Tier 1 ⇒ Tier 2 candidate; `cost_sensitive` classification/extraction ⇒ Tier 3 candidate; `latencyTolerance: low` blocks higher-latency downgrade. Assert `optimizedPrimaryModelId` + lever `applied`/reason per case | Required |
| E3 | `src/lib/engine/calculate.test.ts` | Prompt caching savings calculation | With `cachedInputPercent > 0` and cached rate present: cached token portion priced at `cachedInputPer1MTokensUsd`, remainder at standard input rate; `0%` ⇒ caching lever `applied:false`, savings $0; missing cached rate ⇒ standard fallback + warning | Required |
| E4 | `src/lib/engine/calculate.test.ts` | Batch pricing savings calculation | With `batchEligiblePercent > 0` and batch rates present: batch-request portion at batch input/output rates, remainder standard; assert batch delta and that no request is priced twice; missing batch rate ⇒ standard fallback + warning, lever not applied | Required |
| E5 | `src/lib/engine/calculate.test.ts` | **Non-double-counting proof** (exact lever sequence; caching not applied to replaced model) | Multi-lever line (downgrade + routing + caching + batch + Meterline): assert order downgrade→routing→caching→batch→20% last; cached tokens priced on the **post-downgrade/routed target model**, never the replaced baseline model; assert `sum(applied lever deltas) == baseline − optimized` (±$0.01), line/totals reconcile, Meterline = 20% of post-lever subtotal (not baseline) | Required |
| E6 | `src/lib/engine/calculate.test.ts` | Edge case: 0 requests / already-efficient (`<$50/mo`) setup | `monthlyRequests: 0` ⇒ baseline/optimized/savings all $0, levers not applied with reasons; already-optimal small-model line ⇒ downgrade not applied and `totals.monthlySavingsUsd < 50` (drives honest "already efficient" UI state) | Required |
| E7 | `src/lib/engine/calculate.test.ts` | Determinism | Same `EngineInput` (incl. injected fixture `pricingTable`) run twice ⇒ deep-equal `EngineOutput` (totals, lines, leverTotals, warnings; excluding `calculatedAt` timestamp) | Required (TRD) |
| E8 | `src/lib/engine/calculate.test.ts` | Lever order / routing split correctness | Routing enabled, default split: 30% requests to cheap leg / 70% to primary (sum 100%); per-segment totals match hand computation; custom `cheapPercent` respected; invalid/missing cheap model ⇒ routing disabled for line + warning, calc continues | Required (TRD) |
| L1 | `src/lib/intake/parse.test.ts` | Valid structured intake JSON passes Zod with `inferredFields` | Well-formed LLM JSON (valid enums, in-range percents, allowlisted `modelId`) ⇒ parse succeeds, returns valid `WorkloadLineInput[]`, and preserves `inferredFields[lineId]` exactly (stated fields absent, defaulted fields present) | Required |
| L2 | `src/lib/intake/parse.test.ts` | Invalid/malformed/out-of-range LLM JSON rejected → manual fallback | Parametrized sub-cases (malformed JSON, wrong types, unknown `modelId`/provider, percent >100, negative tokens) ⇒ each rejected with typed parse error (no throw leaking internals, no partial lines); route mapping asserted to `422 AI_SCHEMA_INVALID` so UI falls back to manual form (banner verified in §3) | Required |
| R1 | `src/lib/share/snapshot.test.ts` *(planned path [VERIFY])* | Share snapshot PII-stripping schema | `PublicShareSnapshotSchema` rejects payloads containing `email`/`companyName`/`role`/`ip`/`rawText`; accepts allowlisted snapshot; labels dropped by default | Recommended |
| R2 | `src/lib/rate-limit/*.test.ts` *(planned path [VERIFY])* | Rate-limit / daily-cap counter logic | Sliding-window counts expire correctly; cap reserve allows spend ≤ cap, blocks next reservation > cap (fixture counter, no live LLM call) | Recommended |

### Per-test detail (required tests)

- **E1 Baseline:** build one fixture `WorkloadLineInput` + fixture `PricingEntry[]` (synthetic rates defined in-test); compute expected baseline by independent arithmetic in the test (not by calling the engine); assert line + totals equality. Also assert determinism implicitly via E7.
- **E2 Downgrade gating:** table-driven cases over (`taskType`, `qualityTier`/`latencyTolerance`) asserting target model tier or "not applied" + reason string non-empty. Covers MODEL_TIERS §1 mapping (`must stay frontier`/`good enough is fine`/`cheapest that works`).
- **E3 Caching:** fixture with distinct standard vs cached input rates; expected optimized input cost = `uncachedTokens×standard + cachedTokens×cachedRate` (per segment). Assert caching lever delta equals standard−optimized input-cost difference for the cached portion only.
- **E4 Batch:** fixture with distinct batch input/output rates; expected = `batchRequests×batchTokenCost + standardRequests×standardTokenCost`. Assert batch delta and request-count conservation (`batch + standard == segment requests`).
- **E5 Non-double-counting proof (keystone):** one line exercising all five levers. Independently recompute the running total step-by-step in the test in TRD order, asserting after each step; specifically assert the caching step uses the **replacement (post-downgrade, per-segment) model's cached rate** — compute the (incorrect) baseline-model cached cost and assert the engine result differs from it in the expected direction/magnitude. Final asserts: lever deltas sum to total savings ±$0.01; Meterline delta == 20% × post-lever subtotal.
- **E6 Edges:** zero-request line; 0% prefix line (caching off); already-smallest-model line; missing cached/batch rate fallbacks recorded as warnings; invalid inputs (negative, percent >100) rejected by schema before engine (assert validation error, engine not called / no output).
- **E7 Determinism:** two runs deep-equal (timestamp excluded).
- **E8 Routing:** default 30/70 and one custom split; segment hand-computation; missing-cheap-model degradation.
- **L1/L2:** parse-layer only (no network/LLM call in unit tests — LLM output is a fixture string/object). L2 also asserts the route-handler mapping helper returns `422`/`AI_SCHEMA_INVALID` (mocked at handler boundary if implemented **[VERIFY]** handler test location); the visible banner + manual-form focus is covered by §3.

## 3. Manual Verification Checklist

Run against a deployed (or locally built + seeded) instance. Record date, URL/commit, and results in `BUILD_LOG.md` / PR description. Mark each item Pass/Fail; any Fail blocks submission.

### A. `$5/day` LLM spend cap behavior
- [ ] In a staging/local env, temporarily set `LLM_DAILY_SPEND_CAP_USD` to a tiny test value (e.g. `0.01`) **[VERIFY]** env override path; restart/redeploy so server picks it up. Restore to `5` afterwards.
- [ ] Submit a valid plain-English workload via AI intake until the cap trips. Expected: intake returns `429` with `error.code: "AI_DAILY_CAP_REACHED"` and message *"AI intake is temporarily unavailable because today's usage limit was reached. You can still enter your workload manually."*
- [ ] Confirm **no LLM provider call** was made for the rejected request (server logs show `ai_cap_reached`, no provider usage entry for that request).
- [ ] Confirm UI shows a non-blocking warning banner (not an error wall), the typed text is preserved, and the **manual form calculates successfully** without AI.
- [ ] Confirm per-IP rate limit separately: exceed `POST /api/intake` limit (default 10/hour) from one IP ⇒ `429 RATE_LIMITED` with `Retry-After`; manual form still works.
- [ ] Restore cap env to production value (`5`) and verify a normal intake succeeds once more.

### B. PII stripping on `/r/[slug]`
- [ ] Create a report + lead capture with a real test email (and optional company/role filled). Open the share link in a private/incognito window: page renders KPIs/chart/breakdown read-only with "Create your own" CTA.
- [ ] View-source the page and fetch `GET /api/reports/[slug]`: assert **no** `email`, `company_name`/`companyName`, `role`, IP/`ip_hash`, raw intake text, or secrets anywhere in HTML/JSON/meta tags. Assert free-text workload `label` is absent (default drop policy).
- [ ] Fetch/check the OG image (`/api/og/[slug]` or page meta): 1200×630, shows savings headline only — no PII.
- [ ] Submit an unknown slug ⇒ friendly 404 (no existence leak, no stack trace). Confirm `X-Robots-Tag: noindex, nofollow` present (default) **[VERIFY]**.

### C. Lighthouse mobile scores (deployed URL)
- [ ] Run Lighthouse on the **deployed** URL (`/` and one `/r/[slug]`), Mobile emulation, cold load (clear cache / incognito, throttling on).
- [ ] Record scores (fill in): Performance `[TO_FILL ≥85]` · Accessibility `[TO_FILL ≥90]` · Best Practices `[TO_FILL ≥90]` · SEO `[TO_FILL ≥90 target]`.
- [ ] Any category below threshold: fix and re-run before submission; attach/link the final report(s) in `README.md`.
- [ ] Spot-check a11y beyond the score: keyboard-only pass (Tab order, visible focus, modal trap/Escape), zoom 200% without horizontal scroll, `prefers-reduced-motion` respected.

### D. Release smoke (supporting)
- [ ] `GET /api/health` returns `200` (`db: "connected"`) on deployed env.
- [ ] Full gate locally green: `pnpm lint && pnpm typecheck && pnpm test -- --run && pnpm build`; CI green on `main`.
- [ ] `git log --pretty=format:"%ad" --date=short | sort -u | wc -l` ≥ 5.
