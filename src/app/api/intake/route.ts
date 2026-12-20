import { NextResponse } from "next/server";
import { logApiUsage, reconcileDailyLlmSpend } from "@/lib/db";
import {
  buildIntakeSystemPrompt,
  buildIntakeUserMessage,
} from "@/lib/intake-prompt";
import {
  checkEndpointRateLimit,
  estimateIntakeRequestCostUsd,
  isBodyTooLarge,
  reserveIntakeDailyCap,
} from "@/lib/security/guardrails";
import {
  intakeRequestSchema,
  parseAndValidateIntakeJson,
} from "@/lib/validation/intake";

const INTAKE_TIMEOUT_MS = 12_000;
const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_MODEL = "gpt-4o-mini";

function errorResponse(
  status: number,
  code: string,
  message: string,
  extra?: { retryAfterSec?: number },
) {
  const headers: Record<string, string> = {};
  if (extra?.retryAfterSec !== undefined) {
    headers["Retry-After"] = String(extra.retryAfterSec);
  }
  return NextResponse.json(
    {
      ok: false,
      error: {
        code,
        message,
        ...(extra?.retryAfterSec !== undefined
          ? { retryAfterSec: extra.retryAfterSec }
          : {}),
      },
    },
    { status, headers },
  );
}

interface ChatCompletionPayload {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

export async function POST(request: Request) {
  if (isBodyTooLarge(request, 64 * 1024)) {
    return errorResponse(
      413,
      "PAYLOAD_TOO_LARGE",
      "Request payload is too large.",
    );
  }

  const rateLimit = await checkEndpointRateLimit(request, "/api/intake");
  if (!rateLimit.allowed) {
    await logApiUsage({
      ipHash: rateLimit.ipHash,
      endpoint: "/api/intake",
      statusCode: 429,
    });
    return errorResponse(
      429,
      "RATE_LIMITED",
      "Too many AI intake requests. Please try again later or use the manual calculator below.",
      { retryAfterSec: rateLimit.retryAfterSec },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    await logApiUsage({
      ipHash: rateLimit.ipHash,
      endpoint: "/api/intake",
      statusCode: 400,
    });
    return errorResponse(
      400,
      "INVALID_INPUT",
      "Request body must be valid JSON.",
    );
  }

  const parsedRequest = intakeRequestSchema.safeParse(rawBody);
  if (!parsedRequest.success) {
    await logApiUsage({
      ipHash: rateLimit.ipHash,
      endpoint: "/api/intake",
      statusCode: 400,
    });
    const firstIssue = parsedRequest.error.issues[0];
    return errorResponse(
      400,
      "INVALID_INPUT",
      firstIssue?.message ?? "Please provide a valid workload description.",
    );
  }

  const apiKey = process.env.LLM_API_KEY?.trim();
  if (!apiKey) {
    await logApiUsage({
      ipHash: rateLimit.ipHash,
      endpoint: "/api/intake",
      statusCode: 503,
    });
    return errorResponse(
      503,
      "AI_DISABLED",
      "AI intake is currently disabled because no LLM API key is configured. Please enter your workload manually below.",
    );
  }

  const estimatedCostUsd = estimateIntakeRequestCostUsd(
    parsedRequest.data.description.length,
  );
  const capCheck = await reserveIntakeDailyCap(estimatedCostUsd);
  if (!capCheck.allowed) {
    await logApiUsage({
      ipHash: rateLimit.ipHash,
      endpoint: "/api/intake",
      statusCode: 429,
    });
    return errorResponse(
      429,
      "DAILY_CAP_REACHED",
      "Daily AI intake limit reached. Please use the manual calculator below.",
    );
  }

  const baseUrl = (process.env.LLM_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(
    /\/+$/,
    "",
  );
  const model = process.env.LLM_MODEL?.trim() || DEFAULT_MODEL;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);

  try {
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 1200,
        messages: [
          { role: "system", content: buildIntakeSystemPrompt() },
          {
            role: "user",
            content: buildIntakeUserMessage(parsedRequest.data.description),
          },
        ],
      }),
      signal: controller.signal,
    });

    if (!upstream.ok) {
      await logApiUsage({
        ipHash: rateLimit.ipHash,
        endpoint: "/api/intake",
        statusCode: 502,
        estimatedCostUsd,
      });
      return errorResponse(
        502,
        "AI_UPSTREAM_ERROR",
        "We couldn't reach the extraction service right now. Your text is preserved — please enter your workload manually below.",
      );
    }

    const payload = (await upstream.json()) as ChatCompletionPayload;
    const promptTokens = payload.usage?.prompt_tokens ?? 0;
    const completionTokens = payload.usage?.completion_tokens ?? 0;
    const tokensUsed =
      payload.usage?.total_tokens ?? promptTokens + completionTokens;

    if (capCheck.reserved && (promptTokens > 0 || completionTokens > 0)) {
      const actualCostUsd =
        (promptTokens * 0.15 + completionTokens * 0.6) / 1_000_000;
      await reconcileDailyLlmSpend(
        capCheck.utcDate,
        estimatedCostUsd,
        actualCostUsd,
      ).catch(() => {
        // Keep conservative reservation on reconciliation error.
      });
    }

    const content = payload.choices?.[0]?.message?.content ?? "";
    const validated = parseAndValidateIntakeJson(content);

    if (!validated.ok) {
      await logApiUsage({
        ipHash: rateLimit.ipHash,
        endpoint: "/api/intake",
        statusCode: 422,
        tokensUsed,
        estimatedCostUsd,
      });
      return errorResponse(
        422,
        "INVALID_AI_OUTPUT",
        "We couldn't parse that automatically into valid workload fields. Your text is preserved — please adjust the manual form below.",
      );
    }

    await logApiUsage({
      ipHash: rateLimit.ipHash,
      endpoint: "/api/intake",
      statusCode: 200,
      tokensUsed,
      estimatedCostUsd,
    });

    return NextResponse.json(
      {
        ok: true,
        data: validated.data,
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      await logApiUsage({
        ipHash: rateLimit.ipHash,
        endpoint: "/api/intake",
        statusCode: 504,
        estimatedCostUsd,
      });
      return errorResponse(
        504,
        "AI_TIMEOUT",
        "AI extraction timed out. Your text is preserved — please enter your workload manually below.",
      );
    }
    await logApiUsage({
      ipHash: rateLimit.ipHash,
      endpoint: "/api/intake",
      statusCode: 502,
      estimatedCostUsd,
    });
    return errorResponse(
      502,
      "AI_UPSTREAM_ERROR",
      "We couldn't parse that automatically right now. Your text is preserved — please use the manual form below.",
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
