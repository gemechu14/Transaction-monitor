import { z } from "zod";

import { API_ENVIRONMENTS, API_SECURITY_STAGES, API_STAGES } from "@/config/api-stages";

/** Free text that may be left empty: empty is null. */
const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => value || null);

/** A date from a date field, "2027-06-30", or empty for none. */
const optionalDate = z
  .string()
  .refine((value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value), "Pick a date.")
  .transform((value) => value || null);

/** The API register: optional, filled in on the API page or under "More details". */
export const registerSchema = z.object({
  itsmTicket: optionalText(40, "Keep the ITSM ticket under 41 characters."),
  vpnDetails: optionalText(500, "Keep the VPN details under 501 characters."),
  contractExpiry: optionalDate,
  nextReview: optionalDate,
});

export type RegisterValues = z.input<typeof registerSchema>;

/** The security register. Optional on an edit; a new API needs it all (see securityProblem). */
export const securitySchema = z.object({
  businessOwner: optionalText(120, "Keep the Business Owner under 121 characters."),
  hostingEnvironment: optionalText(120, "Keep the hosting environment under 121 characters."),
  accessClassification: optionalText(120, "Keep the access classification under 121 characters."),
  dataClassification: optionalText(120, "Keep the data classification under 121 characters."),
  connectedSystems: z.array(z.string().trim().min(1).max(120, "Keep each connected system under 121 characters.")).max(30, "List at most 30 connected systems."),
  operationalStatus: optionalText(120, "Keep the operational status under 121 characters."),
});

export type SecurityValues = z.input<typeof securitySchema>;

/** Shortest description that says what the API is for. */
const MIN_PURPOSE = 10;

/** What a new API still needs before it can be added: its purpose and the whole security register. */
export function securityProblem(values: ApiFormValues): { field: keyof ApiFormValues; message: string } | null {
  if (values.description.trim().length < MIN_PURPOSE) {
    return { field: "description", message: `Describe what the API is for (at least ${MIN_PURPOSE} characters).` };
  }
  const missing: [keyof ApiFormValues, string][] = [
    ["businessOwner", "Choose or type the Business Owner."],
    ["hostingEnvironment", "Choose the hosting environment."],
    ["accessClassification", "Choose the access classification."],
    ["dataClassification", "Choose the data classification."],
    ["operationalStatus", "Choose the operational status."],
  ];
  for (const [field, message] of missing) if (!String(values[field] ?? "").trim()) return { field, message };
  if (!values.connectedSystems.length) return { field: "connectedSystems", message: "Add at least one connected system." };
  return null;
}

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
  ...registerSchema.shape,
  ...securitySchema.shape,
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
