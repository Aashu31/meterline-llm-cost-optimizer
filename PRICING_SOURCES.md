# Pricing Sources — Meterline LLM Cost Optimizer

> **Location:** Repository root (`/PRICING_SOURCES.md`)  
> **Status:** Synced 1-to-1 with `src/data/models.ts` (18 models across 6 providers, checked `2026-12-21` via official documentation search)  
> **Manual verification note:** Entries marked `[RE-VERIFY LIVE PAGE]` were populated from official documentation search results on `2026-12-21`; open each linked official page directly before final submission to confirm current live USD rates and SKU IDs (especially Groq/Together Llama tiers and DeepSeek peak/off-peak schedules).

All rates below are USD per **1M tokens**. `batchDiscountPct` in `src/data/models.ts` is stored as a decimal fraction (`0.50` = 50% off). Prompt-cache **write** rates are recorded where published (Anthropic); the cost engine amortizes write overhead conservatively (`max(1 / requestsPerMonth, 0.01)`).

## OpenAI (`openai`)
Official URL: `https://developers.openai.com/api/docs/pricing` — checked `2026-12-21`

| Model ID (`src/data/models.ts`) | Tier | Input / 1M | Output / 1M | Cache Write / 1M | Cache Read / 1M | Batch Discount | Notes |
|---|---|---:|---:|---:|---:|---:|---|
| `openai-gpt-4o` | `flagship` | `$2.50` | `$10.00` | — | `$1.25` | `50%` | `gpt-4o-2024-08-06` class; automatic prefix caching (>1,024 tokens). `[RE-VERIFY LIVE PAGE]` |
| `openai-gpt-4o-mini` | `mid-tier` | `$0.15` | `$0.60` | — | `$0.075` | `50%` | `gpt-4o-mini-2024-07-18` class; 50% batch discount. `[RE-VERIFY LIVE PAGE]` |
| `openai-gpt-4-1-nano` | `small` | `$0.10` | `$0.40` | — | `$0.025` | `50%` | `gpt-4.1-nano-2025-04-14` class; 1M context window. `[RE-VERIFY LIVE PAGE]` |

## Anthropic (`anthropic`)
Official URL: `https://docs.anthropic.com/en/docs/about-claude/pricing` — checked `2026-12-21`

| Model ID (`src/data/models.ts`) | Tier | Input / 1M | Output / 1M | Cache Write / 1M | Cache Read / 1M | Batch Discount | Notes |
|---|---|---:|---:|---:|---:|---:|---|
| `anthropic-claude-opus-5-5` | `flagship` | `$4.00` | `$20.00` | `$5.00` | `$0.20` | `50%` | 5-min cache write 1.25× base input; read 0.05× base input. `[RE-VERIFY LIVE PAGE]` |
| `anthropic-claude-sonnet-5-5` | `mid-tier` | `$2.00` | `$10.00` | `$2.50` | `$0.10` | `50%` | 5-min cache write 1.25× base input; read 0.05× base input. `[RE-VERIFY LIVE PAGE]` |
| `anthropic-claude-haiku-5-5` | `small` | `$0.10` | `$0.50` | `$0.125` | `$0.01` | `50%` | Standard rate for prompts ≤ 100K tokens (`$0.50/$2.50` above 100K). `[RE-VERIFY LIVE PAGE]` |

## Google Gemini (`google`)
Official URL: `https://ai.google.dev/gemini-api/docs/pricing` — checked `2026-12-21`

| Model ID (`src/data/models.ts`) | Tier | Input / 1M | Output / 1M | Cache Write / 1M | Cache Read / 1M | Batch Discount | Notes |
|---|---|---:|---:|---:|---:|---:|---|
| `google-gemini-3-1-pro` | `flagship` | `$2.00` | `$12.00` | — | `$0.20` | `50%` | Baseline ≤ 200K token tier; higher tier applies above 200K. `[RE-VERIFY LIVE PAGE]` |
| `google-gemini-3-8-flash` | `mid-tier` | `$0.75` | `$3.75` | — | `$0.0375` | `50%` | Standard paid-tier Flash pricing; ~95% discount on cache reads. `[RE-VERIFY LIVE PAGE]` |
| `google-gemini-3-1-flash-lite` | `small` | `$0.25` | `$1.50` | — | `$0.0125` | `50%` | High-volume, low-latency Flash-Lite class. `[RE-VERIFY LIVE PAGE]` |

## Mistral (`mistral`)
Official URL: `https://mistral.ai/pricing` — checked `2026-12-21`

| Model ID (`src/data/models.ts`) | Tier | Input / 1M | Output / 1M | Cache Write / 1M | Cache Read / 1M | Batch Discount | Notes |
|---|---|---:|---:|---:|---:|---:|---|
| `mistral-large-4` | `flagship` | `$0.70` | `$2.10` | — | `$0.07` | `50%` | Base rate excluding regional data-residency surcharge (+10%). `[RE-VERIFY LIVE PAGE]` |
| `mistral-small-4` | `mid-tier` | `$0.15` | `$0.60` | — | `$0.015` | `50%` | Mid-tier generalist model (Mistral Medium 3.5 deprecated). `[RE-VERIFY LIVE PAGE]` |
| `mistral-ministral-3-3b` | `small` | `$0.10` | `$0.10` | — | not offered | `50%` | `supportsCaching: false`; edge/lightweight class replacing retired Nemo direct-API SKU. `[RE-VERIFY LIVE PAGE]` |

## DeepSeek (`deepseek`)
Official URL: `https://api-docs.deepseek.com/quick_start/pricing` — checked `2026-12-21`

| Model ID (`src/data/models.ts`) | Tier | Input / 1M | Output / 1M | Cache Write / 1M | Cache Read / 1M | Batch Discount | Notes |
|---|---|---:|---:|---:|---:|---:|---|
| `deepseek-v4-pro` | `flagship` | `$1.32` | `$3.96` | — | `$0.044` | not offered (`0%`) | Peak UTC pricing shown conservatively; off-peak rates are 50% lower. `supportsBatch: false`. `[RE-VERIFY LIVE PAGE]` |
| `deepseek-flash` | `mid-tier` | `$0.30` | `$1.20` | — | `$0.006` | not offered (`0%`) | Peak UTC pricing; replaces legacy `deepseek-chat` alias. `supportsBatch: false`. `[RE-VERIFY LIVE PAGE]` |
| `deepseek-flash-offpeak` | `small` | `$0.15` | `$0.60` | — | `$0.003` | not offered (`0%`) | Off-peak schedule pricing (no separate small/distill SKU on official API). `supportsBatch: false`. `[RE-VERIFY LIVE PAGE]` |

## Hosted Open-Weight — Llama on Groq / Together (`hosted_open_weight`)
Official URLs: `https://www.together.ai/pricing` · `https://console.groq.com/docs/models` — checked `2026-12-21`

| Model ID (`src/data/models.ts`) | Tier | Input / 1M | Output / 1M | Cache Write / 1M | Cache Read / 1M | Batch Discount | Notes |
|---|---|---:|---:|---:|---:|---:|---|
| `together-llama-3-1-405b` | `flagship` | `$3.50` | `$3.50` | — | not offered | not offered (`0%`) | Reference serverless rate; `supportsCaching: false`, `supportsBatch: false`. `[RE-VERIFY LIVE PAGE]` |
| `groq-llama-3-3-70b-versatile` | `mid-tier` | `$0.59` | `$0.79` | — | not offered | `50%` | Published benchmark rate; Groq production access may require enterprise plan. `supportsCaching: false`. `[RE-VERIFY LIVE PAGE]` |
| `groq-llama-3-1-8b-instant` | `small` | `$0.05` | `$0.08` | — | not offered | `50%` | Published benchmark rate; Groq production access may require enterprise plan. `supportsCaching: false`. `[RE-VERIFY LIVE PAGE]` |

## Verification Checklist (Pre-Submission)
- [x] All 18 models in `src/data/models.ts` documented 1-to-1 above with `https://` source URL and `checkedDate`.
- [x] Prompt caching and batch flags matched 1-to-1 (`supportsCaching`, `supportsBatch`, `batchDiscountPct`).
- [ ] Manually spot-check live pricing pages above (especially Groq enterprise Llama rates, DeepSeek peak/off-peak schedules, and regional surcharges) and remove `[RE-VERIFY LIVE PAGE]` tags once confirmed.
