import { MeterlineCalculator } from "@/components/MeterlineCalculator";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-[1120px] items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              className="text-[var(--primary)]"
            >
              <rect
                x="2"
                y="2"
                width="16"
                height="16"
                rx="4"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M6 12.5V9.5M10 12.5V6.5M14 12.5V8"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span className="text-sm font-semibold tracking-tight text-[var(--text)]">
              Meterline
            </span>
            <span className="hidden text-xs text-[var(--text-muted)] sm:inline">
              LLM Cost Optimizer
            </span>
          </div>

          <a
            href="#workload-form"
            className="text-xs font-medium text-[var(--primary)] hover:underline underline-offset-2"
          >
            Jump to calculator
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 sm:px-6 sm:py-12 space-y-10">
        {/* Hero copy matches LANDING_COPY.md verbatim */}
        <section className="max-w-3xl space-y-4">
          <p className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-muted)]">
            Free LLM cost calculator
          </p>
          <h1 className="text-3xl font-semibold leading-[1.08] tracking-[-0.02em] text-[var(--text)] sm:text-5xl">
            See how much you&rsquo;re overpaying for LLMs.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
            Model your workload, apply real optimization levers, get a
            deterministic savings estimate. No login.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-medium text-[var(--text-muted)]">
            <span>Deterministic math</span>
            <span aria-hidden="true">·</span>
            <span>No login required</span>
            <span aria-hidden="true">·</span>
            <span>Your draft stays in your browser</span>
          </div>
        </section>

        <MeterlineCalculator />

        {/* Lightweight FAQ from LANDING_COPY.md */}
        <section
          aria-labelledby="faq-heading"
          className="border-t border-[var(--border)] pt-8 space-y-4"
        >
          <h2
            id="faq-heading"
            className="text-lg font-semibold text-[var(--text)]"
          >
            FAQ
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <details className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-4">
              <summary className="cursor-pointer text-sm font-semibold text-[var(--text)]">
                Is my data stored?
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                Your draft workload lives in <code>localStorage</code> in your
                browser only — nothing leaves the device until you choose to
                save. Plain-English intake text is processed in memory and never
                persisted.
              </p>
            </details>
            <details className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-4">
              <summary className="cursor-pointer text-sm font-semibold text-[var(--text)]">
                How accurate is this?
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                Every rate traces to <code>PRICING_SOURCES.md</code>, tier
                placements follow <code>MODEL_TIERS.md</code>, and lever math is
                deterministic with strict non-double-counting. Results are
                estimates based on your inputs, not a latency or quality
                guarantee.
              </p>
            </details>
            <details className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-4">
              <summary className="cursor-pointer text-sm font-semibold text-[var(--text)]">
                Will a cheaper model hurt quality?
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                Only if you let it. Select <code>must stay frontier</code> to
                keep flagship models, review every inferred badge before
                calculating, and check the per-line reasoning and top-3 options.
              </p>
            </details>
            <details className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-4">
              <summary className="cursor-pointer text-sm font-semibold text-[var(--text)]">
                Why no login, ever?
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                An account wall gets in the way of answering one question fast.
                A read-only estimate doesn&apos;t need identity — email is only
                optional after results.
              </p>
            </details>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-[var(--text-muted)] sm:px-6">
          <span>Meterline LLM Cost Optimizer</span>
          <span>
            Pricing references: <code>PRICING_SOURCES.md</code> · Tiers:{" "}
            <code>MODEL_TIERS.md</code>
          </span>
        </div>
      </footer>
    </div>
  );
}
