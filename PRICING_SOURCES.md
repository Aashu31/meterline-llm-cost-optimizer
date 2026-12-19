# Pricing Sources — Meterline LLM Cost Optimizer

> **Location:** Repository root (`/PRICING_SOURCES.md`)  
> **Status:** Template — **no live price verified yet**  
> **Companions:** `docs/TRD.md` §2.1 (`PricingEntry`), `docs/PRD.md` FR-1, `MODEL_TIERS.md`  
> **Rule:** Do NOT ship a price in the engine until its line below has a real official URL and a real checked date. Replace every `[VERIFY_PRICE]`, `[VERIFY_OFFICIAL_PRICING_URL]`, and `[CHECKED_YYYY-MM-DD]` during manual verification.

This file is the audit trail for the versioned pricing config (`src/lib/engine/pricing.ts`). Each line maps to `PricingEntry` fields in `docs/TRD.md`: `inputPer1MTokensUsd`, `outputPer1MTokensUsd`, `cachedInputPer1MTokensUsd`, `batchInputPer1MTokensUsd`, `batchOutputPer1MTokensUsd`, `sourceUrl`, `lastVerifiedAt`.

**Placeholder legend:**
- `[VERIFY_PRICE]` — replace with the verified per-1M-token USD price from the official pricing page.
- `[VERIFY_OFFICIAL_PRICING_URL]` — replace with the provider's official pricing URL.
- `[CHECKED_YYYY-MM-DD]` — replace with the actual calendar date the price was checked.
- `[VERIFY_MODEL_ID]` — confirm the exact model ID/SKU before use in the engine.

**Support notes:** If a provider/model does not offer prompt caching or batch pricing, record `null` for that rate in the engine config and note "not offered" on the caching/batch line below (still keep the line, with URL + checked date evidencing the check). Prompt-caching *write* prices are recorded for transparency; the MVP engine models the *read* (cached-input) rate only. Batch lines record either the discount % or the $/1M batch rates, whichever the official page publishes.

## OpenAI
- GPT-4o class (flagship) [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- GPT-4o-mini class (mid) [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Nano/mini class (small) [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Prompt caching: write $[VERIFY_PRICE] / read $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Batch pricing: [VERIFY_PRICE] (discount % or $/1M tokens) — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]

## Anthropic
- Claude flagship class [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Claude Sonnet-class (mid) [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Claude Haiku-class (small) [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Prompt caching: write $[VERIFY_PRICE] / read $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Batch pricing: [VERIFY_PRICE] (discount % or $/1M tokens) — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]

## Google Gemini
- Gemini Pro class (flagship) [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Gemini Flash class (mid) [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Gemini Flash-Lite class (small) [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Prompt caching: write $[VERIFY_PRICE] / read $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Batch pricing: [VERIFY_PRICE] (discount % or $/1M tokens) — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]

## Mistral
- Mistral Large class (flagship) [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Mistral Medium class (mid) [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Mistral Small/Nemo-small class (small) [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Prompt caching: write $[VERIFY_PRICE] / read $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Batch pricing: [VERIFY_PRICE] (discount % or $/1M tokens) — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]

## DeepSeek
- DeepSeek flagship class [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- DeepSeek mid class [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- DeepSeek small/distill class [VERIFY_MODEL_ID]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Prompt caching: write $[VERIFY_PRICE] / read $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Batch pricing: [VERIFY_PRICE] (discount % or $/1M tokens) — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]

## Hosted Open-Weight (Llama on Groq/Together)
- Llama 3.x flagship class via Groq/Together [VERIFY_MODEL_ID + VERIFY host]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Llama 3.x mid class via Groq/Together [VERIFY_MODEL_ID + VERIFY host]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Llama 3.x small class via Groq/Together [VERIFY_MODEL_ID + VERIFY host]: input $[VERIFY_PRICE] / output $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Prompt caching: write $[VERIFY_PRICE] / read $[VERIFY_PRICE] per 1M tokens — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]
- Batch pricing: [VERIFY_PRICE] (discount % or $/1M tokens) — [VERIFY_OFFICIAL_PRICING_URL] — checked [CHECKED_YYYY-MM-DD]

## Completion Checklist (before submission)

- [ ] Every model line above replaced with a verified price, official URL, and real checked date.
- [ ] Prompt-caching and batch lines verified per provider (or marked not offered with evidence URL + date).
- [ ] Model IDs confirmed against `MODEL_TIERS.md` tiers (flagship/mid/small).
- [ ] Values copied into `src/lib/engine/pricing.ts` (`PricingEntry.sourceUrl`, `lastVerifiedAt`).
- [ ] No `[VERIFY_PRICE]`, `[VERIFY_OFFICIAL_PRICING_URL]`, or `[CHECKED_YYYY-MM-DD]` placeholder remains.
