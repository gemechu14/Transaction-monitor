import { z } from "zod";

import type { NewRequestPayload, RequestType } from "@/types/integration";

const API_TYPES: RequestType[] = ["NEW_API", "CHANGE_API"];

/** A whole or decimal number typed with optional thousands commas: "12,500" or "120000.50". */
const parseNumber = (text: string) => Number(text.replace(/,/g, "").trim());

/** The New request form. Same rules as the backend, so most mistakes are caught before sending. */
export const newRequestSchema = z
  .object({
    type: z.enum(["NEW_API", "CHANGE_API", "ACCESS", "SUPPORT"]),
    title: z.string().trim().min(6, "Give the request a clear title (at least 6 characters).").max(120),
    reason: z
      .string()
      .trim()
      .min(20, "Explain what you need and why in at least 20 characters.")
      .max(2000, "Keep the explanation under 2,000 characters."),
    requesterKind: z.enum(["INTERNAL", "EXTERNAL"]),
    requesterOrg: z.string().trim().max(80, "Keep the name under 80 characters."),
    source: z.string(),
    apiId: z.string(),
    neededBy: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Enter a valid date."),
    expectedVolume: z.string(),
    expectedValue: z.string(),
    today: z.string(),
  })
  .superRefine((form, ctx) => {
    if (form.requesterOrg.length < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["requesterOrg"],
        message: form.requesterKind === "EXTERNAL" ? "Name the company asking." : "Name the team asking.",
      });
    }
    if (form.neededBy && form.neededBy < form.today) {
      ctx.addIssue({ code: "custom", path: ["neededBy"], message: "The needed-by date can't be in the past." });
    }
    if (form.type === "CHANGE_API" && !form.apiId) {
      ctx.addIssue({ code: "custom", path: ["apiId"], message: "Choose the API to change." });
    }
    if (!API_TYPES.includes(form.type)) return;
    // The app, volume and value are optional; when given, the numbers must make sense.
    const volume = parseNumber(form.expectedVolume);
    if (form.expectedVolume.trim() && (!/^[\d,\s]+$/.test(form.expectedVolume) || !Number.isInteger(volume) || volume < 1)) {
      ctx.addIssue({ code: "custom", path: ["expectedVolume"], message: "Enter a whole number of transactions a month." });
    }
    if (form.expectedValue.trim() && !/^[\d,\s]+(\.\d{1,2})?$/.test(form.expectedValue)) {
      ctx.addIssue({ code: "custom", path: ["expectedValue"], message: "Enter the expected value a month in birr." });
    }
  })
  .transform(
    (form): NewRequestPayload => ({
      type: form.type,
      title: form.title,
      reason: form.reason,
      requesterKind: form.requesterKind,
      requesterOrg: form.requesterOrg,
      source: form.source || null,
      apiId: form.type === "NEW_API" ? null : form.apiId || null,
      neededBy: form.neededBy || null,
      expectedVolume: API_TYPES.includes(form.type) && form.expectedVolume.trim() ? parseNumber(form.expectedVolume) : null,
      expectedValue: API_TYPES.includes(form.type) && form.expectedValue.trim() ? parseNumber(form.expectedValue) : null,
    }),
  );

export type NewRequestForm = z.input<typeof newRequestSchema>;

/** The first problem with the form, keyed by field, or the payload to send. */
export function validateNewRequest(
  form: NewRequestForm,
): { success: true; data: NewRequestPayload } | { success: false; field: keyof NewRequestForm; message: string } {
  const result = newRequestSchema.safeParse(form);
  if (result.success) return { success: true, data: result.data };
  const issue = result.error.issues[0];
  return { success: false, field: issue.path[0] as keyof NewRequestForm, message: issue.message };
}
