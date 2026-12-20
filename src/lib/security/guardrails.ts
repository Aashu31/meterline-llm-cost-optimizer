import { createHash } from "node:crypto";
import {
  countRecentRequests,
  isDatabaseConfigured,
  reserveDailyLlmSpend,
} from "@/lib/db";

const DEFAULT_DAILY_CAP_USD = 5.0;

export const RATE_LIMITS = {
  "/api/intake": { maxRequests: 10, windowMinutes: 10 },
  "/api/leads": { maxRequests: 5, windowMinutes: 10 },
} as const;

export type RateLimitedEndpoint = keyof typeof RATE_LIMITS;

/**
 * Normalizes a client IP and hashes it with a server-side salt using SHA-256.
 * Never returns or logs the raw IP address.
 */
export function hashClientIp(rawIp: string, salt?: string): string {
  const effectiveSalt =
    salt ?? process.env.IP_HASH_SALT?.trim() ?? "meterline-dev-salt";
  const normalizedIp = (rawIp || "unknown").trim().toLowerCase() || "unknown";
  return createHash("sha256")
    .update(`${effectiveSalt}:${normalizedIp}`)
    .digest("hex");
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstHop = forwarded.split(",")[0]?.trim();
    if (firstHop) {
      return firstHop;
    }
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

export function getUtcDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getDailySpendCapUsd(): number {
  const raw = process.env.DAILY_LLM_SPEND_CAP_USD?.trim();
  if (!raw) {
    return DEFAULT_DAILY_CAP_USD;
  }
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) && parsed >= 0
    ? parsed
    : DEFAULT_DAILY_CAP_USD;
}

/**
 * Conservative upper-bound cost estimate for a single AI intake call
 * (chars/4 + prompt overhead + max 1,200 output tokens at conservative pricing).
 */
export function estimateIntakeRequestCostUsd(descriptionLength: number): number {
  const inputTokens = Math.ceil(Math.max(0, descriptionLength) / 4) + 1800;
  const maxOutputTokens = 1200;
  // Conservative rates ($1.00 / 1M input, $4.00 / 1M output) to protect the $5/day cap.
  return (inputTokens * 1.0 + maxOutputTokens * 4.0) / 1_000_000;
}

/**
 * Pure spend-cap check helper: returns true when spending is already at/over
 * cap or when adding this request's estimate would exceed the cap.
 */
export function isDailySpendCapExceeded(
  currentTotalCostUsd: number,
  estimatedRequestCostUsd: number,
  capUsd: number,
): boolean {
  if (
    !Number.isFinite(currentTotalCostUsd) ||
    !Number.isFinite(estimatedRequestCostUsd) ||
    !Number.isFinite(capUsd)
  ) {
    return true;
  }
  return (
    currentTotalCostUsd >= capUsd ||
    currentTotalCostUsd + estimatedRequestCostUsd > capUsd
  );
}

export async function checkEndpointRateLimit(
  request: Request,
  endpoint: RateLimitedEndpoint,
): Promise<{
  allowed: boolean;
  ipHash: string;
  retryAfterSec: number;
}> {
  const ipHash = hashClientIp(extractClientIp(request));
  const rule = RATE_LIMITS[endpoint];

  if (!isDatabaseConfigured()) {
    return { allowed: true, ipHash, retryAfterSec: 0 };
  }

  try {
    const recentCount = await countRecentRequests({
      ipHash,
      endpoint,
      windowMinutes: rule.windowMinutes,
    });

    if (recentCount >= rule.maxRequests) {
      return {
        allowed: false,
        ipHash,
        retryAfterSec: rule.windowMinutes * 60,
      };
    }

    return { allowed: true, ipHash, retryAfterSec: 0 };
  } catch {
    // Fail open only on transient DB read issues to avoid breaking core UX.
    return { allowed: true, ipHash, retryAfterSec: 0 };
  }
}

export async function reserveIntakeDailyCap(
  estimatedCostUsd: number,
): Promise<{
  allowed: boolean;
  reserved: boolean;
  utcDate: string;
  capUsd: number;
}> {
  const utcDate = getUtcDateKey();
  const capUsd = getDailySpendCapUsd();

  if (isDailySpendCapExceeded(0, estimatedCostUsd, capUsd)) {
    return { allowed: false, reserved: false, utcDate, capUsd };
  }

  if (!isDatabaseConfigured()) {
    return { allowed: true, reserved: false, utcDate, capUsd };
  }

  const reservedRow = await reserveDailyLlmSpend(
    utcDate,
    estimatedCostUsd,
    capUsd,
  );

  if (!reservedRow) {
    console.warn(
      JSON.stringify({
        event: "ai_cap_reached",
        utcDate,
        capUsd,
      }),
    );
    return { allowed: false, reserved: false, utcDate, capUsd };
  }

  return { allowed: true, reserved: true, utcDate, capUsd };
}
