import { z } from "zod";

import { API_ENVIRONMENTS, API_SECURITY_STAGES, API_STAGES } from "@/config/api-stages";

/** The add/edit API form. Same rules as the backend, so most mistakes are caught before saving. */
export const apiFormSchema = z.object({
  name: z.string().trim().min(3, "Name the API (at least 3 characters).").max(120),
  version: z.string().trim().regex(/^v\d+(\.\d+){0,2}$/, "Use a version such as v1.0."),
  context: z
    .string()
    .trim()
    .transform((path) => path.toLowerCase().replace(/\/+$/, ""))
    .pipe(z.string().regex(/^\/[a-z0-9\-_/]+$/, "Use a path such as /accounts/balance.")),
  domain: z.string().trim().min(2, "Enter a domain, e.g. Payments.").max(60),
  /** Empty for an internal API. */
  company: z
    .string()
    .trim()
    .max(80, "Keep the company name under 80 characters.")
    .transform((name) => name || null),
  securityStage: z.enum(API_SECURITY_STAGES),
  stage: z.enum(API_STAGES),
  environment: z.enum(API_ENVIRONMENTS),
  description: z.string().trim().max(400, "Keep the description under 400 characters."),
  ownerId: z.string().nullable(),
  consumers: z.array(z.string()),
  docUrl: z
    .string()
    .trim()
    .refine((url) => !url || /^https?:\/\/\S+$/.test(url), "Use a link starting with https://.")
    .transform((url) => url || null),
});

export type ApiFormValues = z.input<typeof apiFormSchema>;
export type ApiFormOutput = z.output<typeof apiFormSchema>;

/** The first problem with the form, keyed by field, or the clean values to send. */
export function validateApiForm(
  values: ApiFormValues,
): { success: true; data: ApiFormOutput } | { success: false; field: keyof ApiFormValues; message: string } {
  const result = apiFormSchema.safeParse(values);
  if (result.success) return { success: true, data: result.data };
  const issue = result.error.issues[0];
  return { success: false, field: issue.path[0] as keyof ApiFormValues, message: issue.message };
}
