import { z } from "zod";

import type { NewDirectivePayload } from "@/types/directives";
import type { TaskPriority } from "@/types/tasks";

/** The issue form. Same limits as the backend. */
export const directiveFormSchema = z
  .object({
    title: z.string().trim().min(6, "Say what is needed in a few words.").max(140, "Keep the title under 140 characters."),
    detail: z
      .string()
      .trim()
      .min(10, "Describe the result you expect in at least 10 characters.")
      .max(2000, "Keep the detail under 2,000 characters."),
    priority: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"] satisfies TaskPriority[]),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the date you need it by."),
    today: z.string(),
  })
  .refine((f) => f.dueDate >= f.today, { path: ["dueDate"], message: "The date can't be in the past." })
  .transform((form): NewDirectivePayload => {
    const { today, ...payload } = form;
    void today;
    return payload;
  });

export type DirectiveForm = z.input<typeof directiveFormSchema>;

export function validateDirective(form: DirectiveForm) {
  const result = directiveFormSchema.safeParse(form);
  if (result.success) return { success: true as const, data: result.data };
  const issue = result.error.issues[0];
  return { success: false as const, field: issue.path[0] as keyof DirectiveForm, message: issue.message };
}

/** The note an action asks for, checked against its shortest length. */
export function noteProblem(note: string, minNote: number, prompt: string): string | null {
  return note.trim().length < minNote ? `${prompt} in at least ${minNote} characters.` : null;
}
