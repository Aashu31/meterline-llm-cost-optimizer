import { Pool } from "pg";
import type {
  LeverBreakdown,
  LineOptimizationResult,
  ProviderId,
  QualityRequirement,
  SavingsTier,
  TaskType,
  WorkloadOptimizationResult,
} from "@/lib/cost-engine/types";
import type { WorkloadLineFormValue } from "@/lib/validation/workload";

const globalForPg = globalThis as typeof globalThis & {
  __meterlinePgPool?: Pool;
};

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!globalForPg.__meterlinePgPool) {
    globalForPg.__meterlinePgPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }

  return globalForPg.__meterlinePgPool;
}

export async function checkDatabaseHealth(): Promise<boolean> {
  if (!isDatabaseConfigured()) {
    return false;
  }
  try {
    const pool = getPool();
    await pool.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}

export interface PublicWorkloadLine {
  id: string;
  label: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPct: number;
  batchablePct: number;
  recommendedModelId: string;
  monthlySavingsUsd: number;
}

export interface PublicReportSnapshot {
  slug: string;
  currency: "USD";
  createdAt: string;
  result: WorkloadOptimizationResult;
  lines: PublicWorkloadLine[];
}

export interface RawReportRow {
  id: string;
  slug: string;
  currency: string;
  current_monthly_usd: string | number;
  optimized_monthly_usd: string | number;
  annual_savings_usd: string | number;
  lever_breakdown_json: unknown;
  created_at: Date | string;
  // Potential stray PII properties intentionally stripped by serializer
  email?: unknown;
  company_name?: unknown;
  companyName?: unknown;
  role?: unknown;
  spend_band?: unknown;
  spendBand?: unknown;
  ip_hash?: unknown;
}

export interface RawWorkloadLineRow {
  id: string;
  label?: string | null;
  provider: string;
  model_id: string;
  requests_per_month: number | string;
  avg_input_tokens: number | string;
  avg_output_tokens: number | string;
  task_type: string;
  quality_requirement: string;
  repeated_prefix_pct: string | number;
  batchable_pct: string | number;
  recommended_model_id: string;
  monthly_savings_usd: string | number;
  email?: unknown;
  company_name?: unknown;
  companyName?: unknown;
  role?: unknown;
  spend_band?: unknown;
  spendBand?: unknown;
}

interface StoredBreakdownJson {
  levers?: LeverBreakdown;
  lines?: LineOptimizationResult[];
  savingsTier?: SavingsTier;
}

function toNumber(value: string | number | undefined, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Strictly constructs a PII-free public report snapshot using an explicit
 * allowlist. Strips email, companyName, role, spendBand, ipHash, and raw
 * free-text labels (replacing labels with safe positional names).
 */
export function serializePublicReport(
  reportRow: RawReportRow,
  lineRows: readonly RawWorkloadLineRow[],
): PublicReportSnapshot {
  const currentMonthlyUsd = toNumber(reportRow.current_monthly_usd);
  const optimizedMonthlyUsd = toNumber(reportRow.optimized_monthly_usd);
  const annualSavingsUsd = toNumber(reportRow.annual_savings_usd);
  const monthlySavingsUsd = Math.max(
    0,
    currentMonthlyUsd - optimizedMonthlyUsd,
  );

  const stored =
    reportRow.lever_breakdown_json &&
    typeof reportRow.lever_breakdown_json === "object"
      ? (reportRow.lever_breakdown_json as StoredBreakdownJson)
      : {};

  const levers: LeverBreakdown = stored.levers ?? {
    downgradeUsd: 0,
    cachingUsd: 0,
    batchUsd: 0,
    routingUsd: 0,
    committedDiscountUsd: 0,
  };

  const savingsTier: SavingsTier =
    stored.savingsTier ??
    (monthlySavingsUsd > 1000
      ? "high"
      : monthlySavingsUsd < 50
        ? "efficient"
        : "moderate");

  const publicLines: PublicWorkloadLine[] = lineRows.map((row, idx) => ({
    id: String(row.id),
    label: `Workload ${idx + 1}`,
    provider: row.provider as ProviderId,
    modelId: String(row.model_id),
    requestsPerMonth: toNumber(row.requests_per_month),
    avgInputTokens: toNumber(row.avg_input_tokens),
    avgOutputTokens: toNumber(row.avg_output_tokens),
    taskType: row.task_type as TaskType,
    qualityRequirement: row.quality_requirement as QualityRequirement,
    repeatedPrefixPct: toNumber(row.repeated_prefix_pct),
    batchablePct: toNumber(row.batchable_pct),
    recommendedModelId: String(row.recommended_model_id),
    monthlySavingsUsd: toNumber(row.monthly_savings_usd),
  }));

  const storedLines = Array.isArray(stored.lines) ? stored.lines : [];
  const lineResults: LineOptimizationResult[] =
    storedLines.length === publicLines.length
      ? storedLines.map((lineResult, idx) => ({
          ...lineResult,
          lineId: publicLines[idx].id,
        }))
      : publicLines.map((line) => ({
          lineId: line.id,
          currentMonthlyUsd: line.monthlySavingsUsd,
          optimizedMonthlyUsd: 0,
          monthlySavingsUsd: line.monthlySavingsUsd,
          annualSavingsUsd: line.monthlySavingsUsd * 12,
          recommendedModelId: line.recommendedModelId,
          recommendationReason: "Snapshot saved with deterministic math.",
          leverOrderApplied: [],
          levers: {
            downgradeUsd: 0,
            cachingUsd: 0,
            batchUsd: 0,
            routingUsd: 0,
            committedDiscountUsd: 0,
          },
          topAlternatives: [],
          isAlreadyEfficient: line.monthlySavingsUsd < 50,
        }));

  const createdAt =
    reportRow.created_at instanceof Date
      ? reportRow.created_at.toISOString()
      : String(reportRow.created_at);

  return {
    slug: String(reportRow.slug),
    currency: "USD",
    createdAt,
    result: {
      currentMonthlyUsd,
      optimizedMonthlyUsd,
      monthlySavingsUsd,
      annualSavingsUsd,
      levers,
      lines: lineResults,
      savingsTier,
    },
    lines: publicLines,
  };
}

export async function saveReportWithLines(
  slug: string,
  result: WorkloadOptimizationResult,
  lines: readonly WorkloadLineFormValue[],
): Promise<{ reportId: string; slug: string }> {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const breakdownJson = JSON.stringify({
      levers: result.levers,
      lines: result.lines,
      savingsTier: result.savingsTier,
    });

    const reportInsert = await client.query<{ id: string; slug: string }>(
      `INSERT INTO reports (
         slug, currency, current_monthly_usd, optimized_monthly_usd,
         annual_savings_usd, lever_breakdown_json, is_public
       )
       VALUES ($1, 'USD', $2, $3, $4, $5::jsonb, true)
       RETURNING id, slug`,
      [
        slug,
        result.currentMonthlyUsd,
        result.optimizedMonthlyUsd,
        result.annualSavingsUsd,
        breakdownJson,
      ],
    );

    const reportId = reportInsert.rows[0].id;

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      const lineResult = result.lines[i];
      await client.query(
        `INSERT INTO workload_lines (
           report_id, label, provider, model_id,
           requests_per_month, avg_input_tokens, avg_output_tokens,
           task_type, quality_requirement, repeated_prefix_pct, batchable_pct,
           inferred_fields_json, recommended_model_id, monthly_savings_usd
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, $13, $14)`,
        [
          reportId,
          line.label.slice(0, 80),
          line.provider,
          line.modelId,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens,
          line.taskType,
          line.qualityRequirement,
          line.repeatedPrefixPct,
          line.batchablePct,
          JSON.stringify(line.inferredFields ?? {}),
          lineResult.recommendedModelId,
          lineResult.monthlySavingsUsd,
        ],
      );
    }

    await client.query("COMMIT");
    return { reportId, slug: reportInsert.rows[0].slug };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function getPublicReportBySlug(
  slug: string,
): Promise<PublicReportSnapshot | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  const pool = getPool();
  const reportQuery = await pool.query<RawReportRow>(
    `SELECT id, slug, currency, current_monthly_usd, optimized_monthly_usd,
            annual_savings_usd, lever_breakdown_json, created_at
     FROM reports
     WHERE slug = $1 AND is_public = true
     LIMIT 1`,
    [slug],
  );

  const reportRow = reportQuery.rows[0];
  if (!reportRow) {
    return null;
  }

  const linesQuery = await pool.query<RawWorkloadLineRow>(
    `SELECT id, provider, model_id, requests_per_month, avg_input_tokens,
            avg_output_tokens, task_type, quality_requirement,
            repeated_prefix_pct, batchable_pct, recommended_model_id,
            monthly_savings_usd
     FROM workload_lines
     WHERE report_id = $1
     ORDER BY created_at ASC`,
    [reportRow.id],
  );

  return serializePublicReport(reportRow, linesQuery.rows);
}

export async function getReportIdBySlug(slug: string): Promise<string | null> {
  const pool = getPool();
  const query = await pool.query<{ id: string }>(
    `SELECT id FROM reports WHERE slug = $1 AND is_public = true LIMIT 1`,
    [slug],
  );
  return query.rows[0]?.id ?? null;
}

export interface SaveLeadInput {
  reportId: string;
  email: string;
  companyName?: string | null;
  role?: string | null;
  spendBand?: string | null;
  wantsPriceAlerts: boolean;
}

export async function saveLead(input: SaveLeadInput): Promise<{ id: string }> {
  const pool = getPool();
  const result = await pool.query<{ id: string }>(
    `INSERT INTO leads (
       report_id, email, company_name, role, spend_band, wants_price_alerts
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [
      input.reportId,
      input.email,
      input.companyName || null,
      input.role || null,
      input.spendBand || null,
      input.wantsPriceAlerts,
    ],
  );
  return result.rows[0];
}

export async function markLeadEmailSent(leadId: string): Promise<void> {
  const pool = getPool();
  await pool.query(
    `UPDATE leads SET email_sent_at = now() WHERE id = $1`,
    [leadId],
  );
}

export async function logApiUsage(input: {
  ipHash: string;
  endpoint: string;
  statusCode: number;
  tokensUsed?: number;
  estimatedCostUsd?: number;
}): Promise<void> {
  if (!isDatabaseConfigured()) {
    return;
  }
  try {
    const pool = getPool();
    await pool.query(
      `INSERT INTO api_usage_logs (
         ip_hash, endpoint, status_code, tokens_used, estimated_cost_usd
       )
       VALUES ($1, $2, $3, $4, $5)`,
      [
        input.ipHash,
        input.endpoint,
        input.statusCode,
        Math.max(0, Math.round(input.tokensUsed ?? 0)),
        Math.max(0, input.estimatedCostUsd ?? 0),
      ],
    );
  } catch {
    // Non-blocking audit log failure.
  }
}

export async function countRecentRequests(input: {
  ipHash: string;
  endpoint: string;
  windowMinutes: number;
}): Promise<number> {
  const pool = getPool();
  const result = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count
     FROM api_usage_logs
     WHERE ip_hash = $1
       AND endpoint = $2
       AND created_at >= now() - make_interval(mins => $3)`,
    [input.ipHash, input.endpoint, input.windowMinutes],
  );
  return Number.parseInt(result.rows[0]?.count ?? "0", 10);
}

export interface DailySpendRow {
  date: string;
  total_requests: number;
  total_cost_usd: string | number;
  cap_usd: string | number;
}

export async function reserveDailyLlmSpend(
  utcDate: string,
  estimatedCostUsd: number,
  capUsd: number,
): Promise<DailySpendRow | null> {
  const pool = getPool();
  await pool.query(
    `INSERT INTO daily_llm_spend (date, total_requests, total_cost_usd, cap_usd, updated_at)
     VALUES ($1::date, 0, 0, $2, now())
     ON CONFLICT (date) DO NOTHING`,
    [utcDate, capUsd],
  );

  const updated = await pool.query<DailySpendRow>(
    `UPDATE daily_llm_spend
     SET total_requests = total_requests + 1,
         total_cost_usd = total_cost_usd + $2,
         updated_at = now()
     WHERE date = $1::date
       AND total_cost_usd < cap_usd
       AND (total_cost_usd + $2) <= cap_usd
     RETURNING date, total_requests, total_cost_usd, cap_usd`,
    [utcDate, estimatedCostUsd],
  );

  return updated.rows[0] ?? null;
}

export async function reconcileDailyLlmSpend(
  utcDate: string,
  estimatedCostUsd: number,
  actualCostUsd: number,
): Promise<void> {
  if (!isDatabaseConfigured()) {
    return;
  }
  const delta = actualCostUsd - estimatedCostUsd;
  const pool = getPool();
  await pool.query(
    `UPDATE daily_llm_spend
     SET total_cost_usd = GREATEST(0, total_cost_usd + $2),
         updated_at = now()
     WHERE date = $1::date`,
    [utcDate, delta],
  );
}
