import { z } from "zod";

import type { MilestoneKind, NewMilestonePayload } from "@/types/impact";

/** The milestone form. Same limits as the backend; a milestone can't be in the future. */
export const milestoneFormSchema = z
  .object({
    title: z.string().trim().min(5, "Write a title of at least 5 characters.").max(120, "Keep the title under 120 characters."),
    detail: z.string().trim().max(300, "Keep the detail under 300 characters."),
    kind: z.enum(["API", "APP", "PLATFORM", "TEAM", "RELIABILITY"] satisfies MilestoneKind[]),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the date."),
    byId: z.string().transform((v) => v || null),
    today: z.string(),
  })
  .refine((f) => f.date <= f.today, { path: ["date"], message: "A milestone can't be in the future." })
  .transform((form): NewMilestonePayload => {
    const { today, ...payload } = form;
    void today;
    return payload;
  });

export type MilestoneForm = z.input<typeof milestoneFormSchema>;

export function validateMilestone(form: MilestoneForm) {
  const result = milestoneFormSchema.safeParse(form);
  if (result.success) return { success: true as const, data: result.data };
  const issue = result.error.issues[0];
  return { success: false as const, field: issue.path[0] as keyof MilestoneForm, message: issue.message };
}
