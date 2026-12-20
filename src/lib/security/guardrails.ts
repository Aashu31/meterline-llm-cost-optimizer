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
  "/api/reports": { maxRequests: 20, windowMinutes: 10 },
} as const;

export type RateLimitedEndpoint = keyof typeof RATE_LIMITS;

let warnedMissingSaltInProd = false;

/**
 * Checks the Content-Length header against a hard byte cap to reject oversized
 * JSON payloads before buffering/parsing in serverless functions.
 */
export function isBodyTooLarge(request: Request, maxBytes: number): boolean {
  const header = request.headers.get("content-length");
  if (!header) {
    return false;
  }
  const length = Number.parseInt(header, 10);
  return Number.isFinite(length) && length > maxBytes;
}

/**
 * Builds an http/https share URL from NEXT_PUBLIC_APP_URL (when valid) or the
 * request origin. Rejects non-http(s) schemes such as javascript:.
 */
export function resolveSafeReportUrl(slug: string, request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        const base = parsed.toString().replace(/\/+$/, "");
        return `${base}/r/${encodeURIComponent(slug)}`;
      }
    } catch {
      // Fall back to request origin below.
    }
  }
  const requestOrigin = new URL(request.url).origin;
  return `${requestOrigin}/r/${encodeURIComponent(slug)}`;
}

/**
 * Normalizes a client IP and hashes it with a server-side salt using SHA-256.
 * Never returns or logs the raw IP address.
 */
export function hashClientIp(rawIp: string, salt?: string): string {
  const envSalt = process.env.IP_HASH_SALT?.trim();
  if (
    !salt &&
    !envSalt &&
    process.env.NODE_ENV === "production" &&
    !warnedMissingSaltInProd
  ) {
    warnedMissingSaltInProd = true;
    console.warn(
      JSON.stringify({
        event: "missing_ip_hash_salt",
        message: "IP_HASH_SALT is not configured in production.",
      }),
    );
  }
  const effectiveSalt = salt ?? envSalt ?? "meterline-dev-salt";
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
