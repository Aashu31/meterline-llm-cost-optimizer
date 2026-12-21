# Landing Copy — Meterline LLM Cost Optimizer

> Developer-first, no hype. Hero copy below matches `docs/UI_UX_DESIGN.md` §2.1 verbatim — do not edit without re-counting words and updating the UI spec.

## 1. Hero Headline

See how much you’re overpaying for LLMs.

*Word count: 7 / 10 ✓ (`See` `how` `much` `you’re` `overpaying` `for` `LLMs`)*

## 2. Hero Subheadline

Model your workload, apply real optimization levers, get a deterministic savings estimate. No login.

*Word count: 14 / 25 ✓ (`Model` `your` `workload,` `apply` `real` `optimization` `levers,` `get` `a` `deterministic` `savings` `estimate.` `No` `login.`)*

## 3. Primary CTA Copy

**Button:** Calculate my savings

*Microcopy (directly beneath the button):* No login required. Your draft stays in your browser — email is only asked for after results.

## 4. Social Proof Block

> **(MOCKED — placeholder for launch)**
>
> “Finally, lever math I can paste into a board deck. Downgrade + caching was 41% of our GPT-4o bill — and nobody had modeled routing.”
> — *Maya R., Head of Engineering, B2B SaaS (mocked quote)*
>
> “It told me $38/mo. Annoying, honest, and exactly why I trusted the >$1k number for our other workload.”
> — *Daniel K., Founding Engineer (mocked quote)*
>
> **Stat bar (mocked):** 12,400+ reports generated · $3.1M estimated savings identified · 1,900 teams · cache + routing = 58% of median savings

*Launch rule: replace every quote/stat above with real, permissioned material before publishing. Never ship mocked proof as real.*

## 5. FAQ

### Is my data stored?
Your draft workload lives in `localStorage` in your browser only — nothing leaves the device until you choose to save. Email is stored only if you submit it after results (to send your report). Public share URLs (`/r/[slug]`) contain a stripped snapshot: no email, no IP, no raw description text, no free-text labels by default. Plain-English intake text is processed in memory, never persisted.

### How accurate is this?
As accurate as your inputs plus our published pricing. Every rate traces to an official provider pricing page with a checked date (`PRICING_SOURCES.md`), tier placements cite public benchmarks (`MODEL_TIERS.md`), and lever math is deterministic with explicit non-double-counting (downgrade → caching on the *post-downgrade active* model → batch → routing → Meterline 20% last). It's an estimate from your stated requests/tokens — not a latency or quality guarantee, and it won't match production to the cent if your real token mix differs.

### Will a cheaper model hurt quality?
Only if you let it. Tell us your quality requirement (`must stay frontier` blocks auto-downgrades; `cheapest that works` enables them), review every inferred field, and check the per-line "why" before calculating. Routing keeps the hard slice on your target model and sends only the easy % cheap — you approve the split.

### How does Meterline make money?
The calculator, reports, and share links are free. Meterline earns margin only if you choose to buy committed capacity through Meterline (the 20% committed-discount lever shown last in your results) **[VERIFY against actual Meterline terms before launch]**. No report is paywalled and no savings number is inflated to create a lead — users under $50/mo savings get an honest "already efficient" answer, not a sales CTA.

### Why no login, ever?
Because you arrived from a tweet, HN thread, or newsletter to answer one question fast. An account wall would cost more conversions than it's worth, and a read-only estimate doesn't need identity. If you want the report emailed, you add your email *after* seeing results — consent follows value, never precedes it.
