const usdWholeFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const usdCentsFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats a USD amount cleanly for KPI cards and breakdowns.
 * - Non-finite or negative-zero inputs normalize to "$0.00".
 * - Values with absolute magnitude >= $1000 render as whole dollars ("$1,235").
 * - Smaller values render with 2 decimals ("$0.00", "$18.60", "$45.50").
 */
export function formatUsd(amount: number): string {
  if (!Number.isFinite(amount)) {
    return "$0.00";
  }
  const normalized = Object.is(amount, -0) || Math.abs(amount) < 0.005 ? 0 : amount;
  if (Math.abs(normalized) >= 1000) {
    return usdWholeFormatter.format(normalized);
  }
  return usdCentsFormatter.format(normalized);
}

/**
 * Formats numerator / denominator as a percentage string with divide-by-zero safety.
 * Returns "0%" when either input is non-finite or denominator <= 0.
 */
export function formatPct(numerator: number, denominator: number): string {
  if (
    !Number.isFinite(numerator) ||
    !Number.isFinite(denominator) ||
    denominator <= 0
  ) {
    return "0%";
  }

  const pct = (numerator / denominator) * 100;
  if (!Number.isFinite(pct) || Math.abs(pct) < 0.05) {
    return "0%";
  }
  if (Math.abs(pct) < 10) {
    const rounded = Math.round(pct * 10) / 10;
    return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
  }
  return `${Math.round(pct)}%`;
}
