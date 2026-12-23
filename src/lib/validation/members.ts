import { z } from "zod";

import type { ExperienceLevel, NewMemberPayload, TeamRole } from "@/types/team";

/** "Java, WSO2 MI, java" to ["Java", "WSO2 MI"]: trimmed, no blanks, no repeats in another case. */
export function splitTags(text: string): string[] {
  const seen = new Map<string, string>();
  for (const tag of text.split(",").map((t) => t.trim()).filter(Boolean)) {
    if (!seen.has(tag.toLowerCase())) seen.set(tag.toLowerCase(), tag);
  }
  return [...seen.values()];
}

const tags = (label: string) =>
  z
    .string()
    .transform(splitTags)
    .pipe(
      z
        .array(z.string().max(40, `Keep each ${label} under 41 characters.`))
        .max(15, `Add at most 15 ${label}s.`),
    );

/** The member form. Mirrors the backend rules so mistakes show before sending. */
export const memberFormSchema = z.object({
  name: z.string().trim().min(3, "Enter the full name.").max(80),
  email: z.string().trim().toLowerCase(),
  jobTitle: z.string().trim().min(3, "Enter the job title.").max(80),
  experience: z.enum(["NEW", "INTERMEDIATE", "EXPERIENCED"] satisfies ExperienceLevel[], {
    message: "Choose an experience level.",
  }),
  weeklyHours: z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter whole hours a week.")
    .transform(Number)
    .pipe(z.number().min(1, "Give at least 1 hour a week.").max(60, "Give at most 60 hours a week.")),
  skills: tags("skill"),
  domains: tags("business area"),
  role: z.enum(["USER", "ADMIN"] satisfies TeamRole[], { message: "Choose member or manager." }),
});

export type MemberForm = z.input<typeof memberFormSchema>;

/** Checks the form; on registering, the email must be a valid address. */
export function validateMember(
  form: MemberForm,
  registering: boolean,
): { success: true; data: NewMemberPayload } | { success: false; field: keyof MemberForm; message: string } {
  const result = memberFormSchema
    .refine((f) => !registering || z.email().safeParse(f.email).success, {
      path: ["email"],
      message: "Enter their Coop email.",
    })
    .safeParse(form);
  if (result.success) return { success: true, data: result.data };
  const issue = result.error.issues[0];
  return { success: false, field: issue.path[0] as keyof MemberForm, message: issue.message };
}

export const leaveFormSchema = z
  .object({
    type: z.string().trim().min(2, "Say what kind of leave.").max(40),
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the first day."),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the last day."),
  })
  .refine((l) => l.from <= l.to, { path: ["to"], message: "Leave must end on or after the day it starts." });

export const reasonFormSchema = z.string().trim().min(5, "Give a reason of at least 5 characters.").max(300);
