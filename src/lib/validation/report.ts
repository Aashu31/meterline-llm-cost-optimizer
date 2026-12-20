import { z } from "zod";

export const reportSlugSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{8,32}$/, "Invalid report link.");

export const spendBandSchema = z.enum([
  "under_500",
  "500_2k",
  "2k_10k",
  "10k_plus",
  "prefer_not_to_say",
]);

export const leadCaptureSchema = z
  .object({
    reportSlug: reportSlugSchema,
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Enter a valid email address.")
      .max(254, "Email must be 254 characters or fewer."),
    companyName: z
      .string()
      .trim()
      .max(120, "Company name must be 120 characters or fewer.")
      .optional(),
    role: z
      .string()
      .trim()
      .max(120, "Role must be 120 characters or fewer.")
      .optional(),
    spendBand: spendBandSchema.optional(),
    wantsPriceAlerts: z.boolean().default(false),
    website: z.string().max(0, "Invalid submission.").optional(),
  })
  .strict();

export type LeadCaptureInput = z.infer<typeof leadCaptureSchema>;
export type SpendBand = z.infer<typeof spendBandSchema>;
