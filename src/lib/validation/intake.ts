import { z } from "zod";

import type { RequestIntake } from "@/types/integration";

/** The integration details form. Same rules as the backend. */
export const intakeSchema = z
  .object({
    businessOwner: z
      .string()
      .trim()
      .min(2, "Name the Business Owner who owns it after go-live.")
      .max(80, "Keep the Business Owner under 80 characters."),
    dataFlow: z.enum(["SEND", "RECEIVE", "BOTH"], { message: "Say which way the data flows." }),
    classification: z.enum(["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"], { message: "Choose the data classification." }),
    personalData: z.enum(["yes", "no"], { message: "Say whether customer personal data is included." }),
    financialData: z.enum(["yes", "no"], { message: "Say whether account, balance or transaction data is included." }),
    connectivity: z.enum(["INTERNAL_NETWORK", "VPN", "PRIVATE_LINK", "INTERNET"], { message: "Choose the connectivity." }),
    style: z.enum(["REST", "SOAP", "FILE", "MESSAGING", "OTHER"], { message: "Choose the integration style." }),
    country: z.string().trim().max(60, "Keep the country under 60 characters."),
    serverLocation: z.string().trim().max(120, "Keep the server location under 120 characters."),
    external: z.boolean(),
  })
  .superRefine((form, ctx) => {
    if (form.external && !form.country) ctx.addIssue({ code: "custom", path: ["country"], message: "Give the company's country." });
  })
  .transform(
    (form): RequestIntake => ({
      businessOwner: form.businessOwner,
      dataFlow: form.dataFlow,
      classification: form.classification,
      personalData: form.personalData === "yes",
      financialData: form.financialData === "yes",
      connectivity: form.connectivity,
      style: form.style,
      country: form.country || null,
      serverLocation: form.serverLocation || null,
    }),
  );

export type IntakeForm = { [K in keyof z.input<typeof intakeSchema>]: K extends "external" ? boolean : string };

/** The form for an intake, empty or from what was saved. */
export function intakeForm(intake: RequestIntake | null, external: boolean): IntakeForm {
  const yesNo = (v: boolean | undefined) => (v === undefined ? "" : v ? "yes" : "no");
  return {
    businessOwner: intake?.businessOwner ?? "",
    dataFlow: intake?.dataFlow ?? "",
    classification: intake?.classification ?? "",
    personalData: yesNo(intake?.personalData),
    financialData: yesNo(intake?.financialData),
    connectivity: intake?.connectivity ?? "",
    style: intake?.style ?? "",
    country: intake?.country ?? "",
    serverLocation: intake?.serverLocation ?? "",
    external,
  };
}

/** The first problem with the form, keyed by field, or the intake to send. */
export function validateIntake(
  form: IntakeForm,
): { success: true; data: RequestIntake } | { success: false; field: keyof IntakeForm; message: string } {
  const result = intakeSchema.safeParse(form);
  if (result.success) return { success: true, data: result.data };
  const issue = result.error.issues[0];
  return { success: false, field: issue.path[0] as keyof IntakeForm, message: issue.message };
}
