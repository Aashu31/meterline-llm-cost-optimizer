import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { ResultsView } from "@/components/results/ResultsView";
import { getPublicReportBySlug } from "@/lib/db";
import { formatPct, formatUsd } from "@/lib/format";
import { reportSlugSchema } from "@/lib/validation/report";
import type { WorkloadLineFormValue } from "@/lib/validation/workload";

interface SharePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: SharePageProps): Promise<Metadata> {
  const { slug } = await params;
  const parsedSlug = reportSlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    return {
      title: "Report not found · Meterline",
      robots: { index: false, follow: false },
    };
  }

  const report = await getPublicReportBySlug(parsedSlug.data);
  if (!report) {
    return {
      title: "Report not found · Meterline",
      robots: { index: false, follow: false },
    };
  }

  const {
    currentMonthlyUsd,
    optimizedMonthlyUsd,
    monthlySavingsUsd,
    annualSavingsUsd,
  } = report.result;
  const pct = formatPct(monthlySavingsUsd, currentMonthlyUsd);
  const title = `Save ${formatUsd(annualSavingsUsd)}/yr on LLM APIs · Meterline`;
  const description = `Current ${formatUsd(currentMonthlyUsd)}/mo → Optimized ${formatUsd(optimizedMonthlyUsd)}/mo (${pct} lower). Deterministic estimate, zero PII.`;
  const ogImageUrl = `/api/og/${parsedSlug.data}`;

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      type: "website",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

async function SharedReportContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const parsedSlug = reportSlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    notFound();
  }

  const report = await getPublicReportBySlug(parsedSlug.data);
  if (!report) {
    notFound();
  }

  const sourceLines: WorkloadLineFormValue[] = report.lines.map((line) => ({
    id: line.id,
    label: line.label,
    provider: line.provider,
    modelId: line.modelId,
    requestsPerMonth: line.requestsPerMonth,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    repeatedPrefixPct: line.repeatedPrefixPct,
    batchablePct: line.batchablePct,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm">
        <div className="space-y-0.5">
          <p className="font-medium text-[var(--text)]">
            Shared estimate · Read-only
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Public snapshot generated with zero personal data.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex min-h-[40px] items-center rounded-[6px] bg-[var(--primary)] px-4 text-xs font-semibold text-[var(--primary-ink)] transition hover:opacity-95"
        >
          Run your own LLM cost audit →
        </Link>
      </div>

      <ResultsView
        result={report.result}
        sourceLines={sourceLines}
        readOnly
      />

      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 text-center space-y-2">
        <p className="text-sm font-medium text-[var(--text)]">
          Want to model your own prompts, caching, and batch volume?
        </p>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-ink)] transition hover:opacity-95"
        >
          Run your own LLM cost audit →
        </Link>
      </div>
    </div>
  );
}

export default function SharedReportPage({ params }: SharePageProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex w-full max-w-[1120px] items-center justify-between px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--text)]"
          >
            <span>Meterline</span>
            <span className="text-xs font-normal text-[var(--text-muted)]">
              LLM Cost Optimizer
            </span>
          </Link>
          <Link
            href="/"
            className="text-xs font-medium text-[var(--primary)] underline-offset-2 hover:underline"
          >
            Run your own audit →
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 sm:px-6">
        <Suspense
          fallback={
            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-8 text-sm text-[var(--text-muted)]">
              Loading shared report…
            </div>
          }
        >
          <SharedReportContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
