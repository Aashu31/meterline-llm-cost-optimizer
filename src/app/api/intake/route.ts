import { NextResponse } from "next/server";
import {
  buildIntakeSystemPrompt,
  buildIntakeUserMessage,
} from "@/lib/intake-prompt";
import {
  intakeRequestSchema,
  parseAndValidateIntakeJson,
} from "@/lib/validation/intake";

const INTAKE_TIMEOUT_MS = 12_000;
const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_MODEL = "gpt-4o-mini";

function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json(
    {
      ok: false,
      error: { code, message },
    },
    { status },
  );
}

interface ChatCompletionPayload {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse(
      400,
      "INVALID_INPUT",
      "Request body must be valid JSON.",
    );
  }

  const parsedRequest = intakeRequestSchema.safeParse(rawBody);
  if (!parsedRequest.success) {
    const firstIssue = parsedRequest.error.issues[0];
    return errorResponse(
      400,
      "INVALID_INPUT",
      firstIssue?.message ?? "Please provide a valid workload description.",
    );
  }

  const apiKey = process.env.LLM_API_KEY?.trim();
  if (!apiKey) {
    return errorResponse(
      503,
      "AI_DISABLED",
      "AI intake is currently disabled because no LLM API key is configured. Please enter your workload manually below.",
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
      return errorResponse(
        502,
        "AI_UPSTREAM_ERROR",
        "We couldn't reach the extraction service right now. Your text is preserved — please enter your workload manually below.",
      );
    }

    const payload = (await upstream.json()) as ChatCompletionPayload;
    const content = payload.choices?.[0]?.message?.content ?? "";
    const validated = parseAndValidateIntakeJson(content);

    if (!validated.ok) {
      return errorResponse(
        422,
        "INVALID_AI_OUTPUT",
        "We couldn't parse that automatically into valid workload fields. Your text is preserved — please adjust the manual form below.",
      );
    }

    return NextResponse.json(
      {
        ok: true,
        data: validated.data,
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return errorResponse(
        504,
        "AI_TIMEOUT",
        "AI extraction timed out. Your text is preserved — please enter your workload manually below.",
      );
    }
    return errorResponse(
      502,
      "AI_UPSTREAM_ERROR",
      "We couldn't parse that automatically right now. Your text is preserved — please use the manual form below.",
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
