import { z } from "zod";

/** Matches the backend's limit for a channel description. */
export const MAX_CHANNEL_DESCRIPTION = 300;

/* ---------- User management ---------- */

const userEmailSchema = z
  .string()
  .trim()
  .min(1, "Enter the user's email address.")
  .pipe(z.email("Enter a valid email address, e.g. name@coopbankoromiasc.com."));

/** Checks the email in the add-user and edit-user dialogs. */
export function validateUserEmail(
  value: string,
): { success: true; email: string } | { success: false; error: string } {
  const result = userEmailSchema.safeParse(value);
  return result.success
    ? { success: true, email: result.data }
    : { success: false, error: result.error.issues[0]?.message ?? "Enter a valid email address." };
}

/* ---------- Channel details ---------- */

const ownerSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z
    .string()
    .trim()
    .refine((email) => email === "" || z.email().safeParse(email).success, {
      message: "isn't a valid email.",
    }),
});

const channelInfoSchema = z
  .object({
    description: z
      .string()
      .max(MAX_CHANNEL_DESCRIPTION, `Keep the description under ${MAX_CHANNEL_DESCRIPTION} characters.`),
    owners: z.array(ownerSchema),
    type: z.string(),
    months: z.array(z.number()),
  })
  .superRefine((value, ctx) => {
    // The same email twice: flag both rows.
    const firstRow = new Map<string, number>();
    value.owners.forEach((owner, index) => {
      const key = owner.email.trim().toLowerCase();
      if (!key) return;
      const first = firstRow.get(key);
      if (first === undefined) {
        firstRow.set(key, index);
        return;
      }
      for (const row of [first, index]) {
        ctx.addIssue({
          code: "custom",
          path: ["owners", row, "email"],
          message: `${owner.email.trim()} is listed more than once.`,
        });
      }
    });
    if (value.type === "seasonal" && value.months.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["months"],
        message: "Pick at least one month for a seasonal channel.",
      });
    }
  });

export type ChannelInfoInput = z.input<typeof channelInfoSchema>;

/**
 * Same rules as the backend, so most mistakes are caught before the round trip.
 * Returns the first message to show and the owner rows (by id) to outline in red.
 */
export function validateChannelInfo(
  input: ChannelInfoInput,
): { success: true } | { success: false; message: string; badOwnerIds: number[] } {
  const result = channelInfoSchema.safeParse(input);
  if (result.success) return { success: true };

  const badOwnerIds = new Set<number>();
  let message: string | undefined;
  for (const issue of result.error.issues) {
    const [field, index] = issue.path;
    if (field === "owners" && typeof index === "number") {
      const owner = input.owners[index];
      if (owner) badOwnerIds.add(owner.id);
      // Format errors read "<email> isn't a valid email."; duplicates already name the email.
      const text =
        issue.message === "isn't a valid email." && owner
          ? `"${owner.email.trim()}" ${issue.message}`
          : issue.message;
      message ??= text;
    } else {
      message ??= issue.message;
    }
  }
  return { success: false, message: message ?? "Check the details.", badOwnerIds: [...badOwnerIds] };
}
