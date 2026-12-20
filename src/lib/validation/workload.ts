import { z } from "zod";
import { PROVIDER_IDS, getModelById } from "@/data/models";
import type {
  ProviderId,
  QualityRequirement,
  TaskType,
} from "@/lib/cost-engine/types";

export const providerIdSchema = z.enum(
  PROVIDER_IDS as unknown as [ProviderId, ...ProviderId[]],
);

export const taskTypeSchema = z.enum([
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
] as [TaskType, ...TaskType[]]);

export const qualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as [QualityRequirement, ...QualityRequirement[]]);

export const workloadLineSchema = z
  .object({
    id: z.string().trim().min(1, "Line ID is required.").max(64),
    label: z
      .string()
      .trim()
      .min(1, "Enter a short workload label.")
      .max(80, "Label must be 80 characters or fewer."),
    provider: providerIdSchema,
    modelId: z.string().trim().min(1, "Select a model.").max(120),
    requestsPerMonth: z
      .number()
      .int("Must be a whole number.")
      .min(0, "Cannot be negative.")
      .max(1_000_000_000, "Must be 1,000,000,000 or fewer."),
    avgInputTokens: z
      .number()
      .int("Must be a whole number.")
      .min(0, "Cannot be negative.")
      .max(2_000_000, "Must be 2,000,000 or fewer."),
    avgOutputTokens: z
      .number()
      .int("Must be a whole number.")
      .min(0, "Cannot be negative.")
      .max(2_000_000, "Must be 2,000,000 or fewer."),
    taskType: taskTypeSchema,
    qualityRequirement: qualityRequirementSchema,
    repeatedPrefixPct: z
      .number()
      .min(0, "Must be between 0 and 100.")
      .max(100, "Must be between 0 and 100."),
    batchablePct: z
      .number()
      .min(0, "Must be between 0 and 100.")
      .max(100, "Must be between 0 and 100."),
    inferredFields: z.record(z.string(), z.boolean()).optional(),
  })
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
        message: `Model "${line.modelId}" does not belong to provider "${line.provider}".`,
      });
    }
  });

export const workloadFormSchema = z.object({
  lines: z
    .array(workloadLineSchema)
    .min(1, "Add at least one workload line.")
    .max(20, "Maximum of 20 workload lines."),
});

export type WorkloadLineFormValue = z.infer<typeof workloadLineSchema>;
export type WorkloadFormValue = z.infer<typeof workloadFormSchema>;
