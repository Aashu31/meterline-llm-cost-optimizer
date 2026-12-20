export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-24 text-center">
      <div className="max-w-xl space-y-4">
        <p className="text-sm font-medium uppercase tracking-widest text-zinc-500">
          Meterline
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          LLM Cost Optimizer
        </h1>
        <p className="text-base text-zinc-600 dark:text-zinc-400">
          Phase 1 foundation is live. Model pricing registry, quality tiers, and
          deterministic cost-engine types are configured.
        </p>
      </div>
    </main>
  );
}
