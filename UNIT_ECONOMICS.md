# Unit Economics — Meterline LLM Cost Optimizer

> All commercial figures below are **[ASSUMED for modelling — VERIFY against actual Meterline terms]**; formulas are exact given those assumptions. Funnel anchors come from `GTM.md` Week 1 (25 reports → 3 calls).

## 1. Customer Value (LTV)

| Assumption | Value | Basis |
|---|---|---|
| Managed LLM spend / customer | $10,000/mo | Conservative point inside GTM ICP ($5k–$50k/mo) |
| Meterline take rate | 12% of spend | **[ASSUMED — VERIFY]** committed-discount economics |
| Revenue / customer / mo | $10,000 × 12% = **$1,200** | ACV (revenue) = $1,200 × 12 = **$14,400** |
| Gross margin | 70% **[ASSUMED]** | After infra/support |
| Gross profit / customer / mo | $1,200 × 70% = **$840** | GP ACV = $840 × 12 = $10,080 |
| Retention horizon | 24 months | Implied churn ≈ 1/24 ≈ **4.2%/mo** |

**LTV (gross profit) = $840 × 24 = $20,160.** (LTV revenue = $1,200 × 24 = $28,800.)

## 2. CAC per GTM Channel

Founder time valued at **$100/hr [ASSUMED]**; $0 cash spend (GTM = zero paid budget). Baseline funnel (see §3): Report→Paying = 3.0%, so **33.3 reports per paying customer**. `CAC = cost per report × 33.3`.

| Channel (per `GTM.md`) | Cost / report | Arithmetic | CAC / paying customer | Payback (CAC ÷ $840 GP/mo) |
|---|---|---|---|---|
| Organic / community | $15 | 6 hrs/mo × $100 ÷ 40 reports/mo | $15 × 33.3 ≈ **$500** | 0.6 mo |
| Show HN / Product Hunt | $33 | 20 launch hrs × $100 ÷ 60 launch reports | $33 × 33.3 ≈ **$1,110** | 1.3 mo |
| Direct outbound teardowns | $150 | 1.5 hrs/report × $100 | $150 × 33.3 ≈ **$5,000** | 6.0 mo |
| Meterline-only gateway benchmark | $4 | 4 hrs/mo × $100 ÷ 100 in-console reports/mo | $4 × 33.3 ≈ **$133** | 0.2 mo |

All channels clear 3:1 LTV:CAC at baseline (teardowns tightest at 4.0×).

## 3. Funnel Conversion Math (Profitability Threshold)

**Baseline funnel:** Report→Call **12%** (GTM Week 1: 3 ÷ 25) × Call→Paying **25% [ASSUMED, no sales data yet]** = **Report→Paying 3.0%**.

**Tool monthly costs:** hosting/DB/email $50 **[ASSUMED]** + LLM intake allowance $50 (hard cap: $5/day = $150/mo max) + build amortisation (120 hrs × $100 ÷ 24 mo = $500/mo) = **$600/mo** ($100/mo cash-only).

**Break-even:** new paying customers/mo = $600 ÷ $840 GP/mo/customer = **0.71 ⇒ 1 customer/mo** ($100 ÷ $840 = 0.12 cash-only).

**Required rates at GTM Month-1 volume (100 reports):** Report→Paying ≥ 1 ÷ 100 = **1.0%**; at 25% close rate, Report→Call ≥ 1.0% ÷ 25% = **4.0%**. Planned 12% × 25% = 3.0% yields 3 customers/mo ⇒ $2,520 GP/mo vs $600 cost (**4.2× coverage**).

## 4. Path to $1M ARR in 18 Months

- Paying customers needed: $1,000,000 ÷ $14,400 ACV = 69.4 ⇒ **70 customers**.
- Churn replacement during an 18-mo ramp (avg base ≈35): 35 × 18 × 4.2% ≈ **27 lost** ⇒ gross adds ≈ 70 + 27 = **97**.
- Reports required: 97 ÷ 3.0% ≈ **3,200 cumulative** (≈178/mo avg; ~250/mo exit run-rate).
- Calls required: 97 ÷ 25% ≈ **388 cumulative** (≈22/mo avg; ~30/mo exit run-rate, yielding ~7–8 adds/mo to cover ~3/mo churn plus growth).

## 5. Key Sensitivity / Assumption Check

**Call→Paying close rate (25%) breaks first.** Unlike managed spend (qualifiable at intake) and Report→Call (GTM-anchored), it has zero observed data. At 12.5% (2× worse): Report→Paying halves to 1.5%, teardown CAC doubles to ~$10,000 (payback 12 mo, LTV:CAC 2.0×, breaching ≤⅓-LTV), and $1M needs ~6,400 reports. Mitigation: reserve teardowns for proof/referrals, shift to gateway/organic, disqualify <$10k/mo spend pre-call.
