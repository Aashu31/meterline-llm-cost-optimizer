# Metrics — Meterline LLM Cost Optimizer

> Low-frequency lead-gen tool (used a few times/year per buyer): **no DAU**. Targets below are planning targets **[ASSUMED]** anchored to `GTM.md` Week 1 and `UNIT_ECONOMICS.md` funnel (Report→Call 12%, Call→Paying 25%).

## 1. North Star Metric & Why

**Monthly Qualified High-Savings Reports (email-saved or call-booked)** = distinct reports/month where modeled savings **> $1,000/mo** AND (lead email saved OR Meterline call booked). Counted monthly, deduplicated by internal report ID.

Why: it is the only count tied simultaneously to buyer value (a four-figure monthly saving worth forwarding) and Meterline revenue (qualified >$1,000/mo leads get the committed-pricing CTA; <$50/mo "already efficient" reports correctly score zero). Visits/reports alone reward curiosity; this rewards qualified demand. **Month-1 target: 12** (100 reports × ~30% high-savings × ~40% email/call capture **[TARGET/ASSUMED]**).

## 2. Three Input Metrics That Drive It

1. **Intake Completion Rate** = `calculate_clicked ÷ workload_started`; **target ≥50%**. (Overall visit→report stays ≥5% per GTM Week 1: 25 ÷ 500.) Levers: hero clarity, example chips, inferred-field review friction.
2. **AI-to-Results Conversion + Fallback Recovery** = `results_viewed (AI path) ÷ ai_intake_submitted`; **target ≥70%**, with **Fallback Recovery** = manual results after AI failure ÷ AI failures **≥40%**. Levers: prompt/schema quality (`PROMPTS.md`), timeout/cap banners, preserved text. Failures must recover manually, never dead-end.
3. **Share Click-to-New-Report Rate** = new reports started from `/r/[slug]` ÷ `share_page_viewed`; **target ≥10%**. Levers: copy-link friction (target: `share_created ÷ results_viewed` ≥15%), OG card headline, "create your own" CTA on shared pages.

## 3. What We'd Instrument First (Day 1, zero PII in analytics)

Server/client events — never send email, IP, raw intake text, company, or free-text labels to analytics:

| Event | Key properties |
|---|---|
| `landing_view` | `utm_source`, `utm_medium`, `device_type` |
| `workload_started` | `intake_path` (`ai`/`manual`), `line_count` |
| `ai_intake_submitted` / `ai_intake_completed` | `outcome` (`success`/`invalid`/`timeout`/`cap`/`rate_limited`/`unavailable`), `line_count` |
| `calculate_clicked` / `results_viewed` | `savings_band` (`lt_50`/`50_1000`/`gt_1000`), `line_count`, `pricing_version`, `intake_path` incl. `fallback_recovered` |
| `email_captured` (server-side, boolean only) | `savings_band`, `report_id` (internal, unlinked in analytics) |
| `share_created` / `share_page_viewed` | `savings_band`, `referrer_host` (share views only) |
| `cta_clicked` / `call_booked` (server-side) | `savings_band`, `report_id` (internal) |

North Star is computed server-side by joining `email_captured`/`call_booked` to the internal report ID; analytics receives only bands/counts.

## 4. Pivot Threshold (Kill / Change-Direction Signal)

**By end of Week 8** — provided ≥1,000 landing views and ≥150 reports have accumulated — if trailing-4-week North Star is **<5/month** AND Report→Call is **<4%** (below the `UNIT_ECONOMICS.md` break-even floor) after two hero/intake iterations, **pivot distribution to the Meterline-only gateway-benchmark channel** (§5 of `GTM.md`) and pause community-led launches. If North Star ≥5/mo but calls lag, fix CTA/offer only — do not change channel.
