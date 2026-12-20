import { z } from "zod";
import { getModelById } from "@/data/models";
import {
  providerIdSchema,
  qualityRequirementSchema,
  taskTypeSchema,
} from "@/lib/validation/workload";

export const INTAKE_MIN_CHARS = 10;
export const INTAKE_MAX_CHARS = 2000;

export const intakeRequestSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(
        INTAKE_MIN_CHARS,
        `Please describe your workload in at least ${INTAKE_MIN_CHARS} characters.`,
      )
      .max(
        INTAKE_MAX_CHARS,
        `Please keep your description under ${INTAKE_MAX_CHARS} characters.`,
      ),
  })
  .strict();

export const intakeInferredFieldsSchema = z
  .object({
    label: z.boolean(),
    provider: z.boolean(),
    modelId: z.boolean(),
    requestsPerMonth: z.boolean(),
    avgInputTokens: z.boolean(),
    avgOutputTokens: z.boolean(),
    taskType: z.boolean(),
    qualityRequirement: z.boolean(),
    repeatedPrefixPct: z.boolean(),
    batchablePct: z.boolean(),
  })
  .strict();

export const intakeLineSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    label: z.string().trim().min(1).max(80),
    provider: providerIdSchema,
    modelId: z.string().trim().min(1).max(120),
    requestsPerMonth: z.number().int().min(0).max(1_000_000_000),
    avgInputTokens: z.number().int().min(0).max(2_000_000),
    avgOutputTokens: z.number().int().min(0).max(2_000_000),
    taskType: taskTypeSchema,
    qualityRequirement: qualityRequirementSchema,
    repeatedPrefixPct: z.number().min(0).max(100),
    batchablePct: z.number().min(0).max(100),
    inferredFields: intakeInferredFieldsSchema,
    confidenceNote: z.string().trim().max(240).optional(),
  })
  .strict()
  .superRefine((line, ctx) => {
    const model = getModelById(line.modelId);
    if (!model) {
      ctx.addIssue({
        code: "custom",
        path: ["modelId"],
        message: `Unknown model "${line.modelId}".`,
      });
      return;
    }
    if (model.provider !== line.provider) {
      ctx.addIssue({
        code: "custom",
        path: ["modelId"],
        message: `Model "${line.modelId}" does not match provider "${line.provider}".`,
      });
    }
  });

export const intakeResponseSchema = z
  .object({
    lines: z.array(intakeLineSchema).min(1).max(10),
    assumptionsSummary: z.string().trim().max(400).optional(),
  })
  .strict();

export type IntakeRequest = z.infer<typeof intakeRequestSchema>;
export type IntakeInferredFields = z.infer<typeof intakeInferredFieldsSchema>;
export type IntakeLine = z.infer<typeof intakeLineSchema>;
export type IntakeResponse = z.infer<typeof intakeResponseSchema>;

export type ParseIntakeResult =
  | { ok: true; data: IntakeResponse }
  | { ok: false; error: string };

function stripJsonCodeFence(rawText: string): string {
  const trimmed = rawText.trim();
  const fenceMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

/**
 * Safely parses and Zod-validates raw LLM output for plain-English intake.
 * Strips accidental ```json markdown fences; never uses eval.
 */
export function parseAndValidateIntakeJson(rawText: string): ParseIntakeResult {
  if (typeof rawText !== "string" || rawText.trim().length === 0) {
    return { ok: false, error: "AI returned an empty response." };
  }

  const cleaned = stripJsonCodeFence(rawText);

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return { ok: false, error: "AI output was not valid JSON." };
  }

  const validated = intakeResponseSchema.safeParse(parsed);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    const path =
      firstIssue && firstIssue.path.length > 0
        ? `${firstIssue.path.join(".")}: `
        : "";
    return {
      ok: false,
      error: `AI output failed validation (${path}${firstIssue?.message ?? "invalid schema"}).`,
    };
  }

  return { ok: true, data: validated.data };
}
