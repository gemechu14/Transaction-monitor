import { z } from "zod";

/** Why an API is changed. Everyone gives one, the manager too. Same rule as the backend. */
export const reasonSchema = z
  .string()
  .trim()
  .min(5, "Say why you are making this change (at least 5 characters).")
  .max(500, "Keep the reason under 500 characters.");

/** The reason, or the message to show. */
export function checkReason(value: string): { reason: string } | { error: string } {
  const result = reasonSchema.safeParse(value);
  return result.success ? { reason: result.data } : { error: result.error.issues[0].message };
}
