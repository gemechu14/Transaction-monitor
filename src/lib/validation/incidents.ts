import { z } from "zod";

import type { IncidentSeverity, NewIncidentPayload } from "@/types/incidents";

const optional = z
  .string()
  .trim()
  .transform((v) => v || null);

/** The report form. Same limits as the backend. */
export const incidentFormSchema = z.object({
  title: z.string().trim().min(6, "Describe the incident in a few words.").max(140, "Keep the title under 140 characters."),
  severity: z.enum(["SEV1", "SEV2", "SEV3", "SEV4"] satisfies IncidentSeverity[]),
  apiId: optional,
  partner: optional.pipe(z.string().max(80, "Keep the partner name under 80 characters.").nullable()),
  impact: z
    .string()
    .trim()
    .min(5, "Describe who or what is affected.")
    .max(400, "Keep the impact under 400 characters."),
  ownerId: optional,
}) satisfies z.ZodType<NewIncidentPayload, unknown>;

export type IncidentForm = z.input<typeof incidentFormSchema>;

export function validateIncident(form: IncidentForm) {
  const result = incidentFormSchema.safeParse(form);
  if (result.success) return { success: true as const, data: result.data };
  const issue = result.error.issues[0];
  return { success: false as const, field: issue.path[0] as keyof IncidentForm, message: issue.message };
}
