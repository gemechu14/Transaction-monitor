import { z } from "zod";

/**
 * Sign-in form. The identifier is a username or an email, so it is only
 * checked for presence; the server decides whether it matches an account.
 */
export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your username or email"),
  password: z.string().min(1, "Enter your password"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type LoginField = keyof LoginInput;
export type LoginFieldErrors = Partial<Record<LoginField, string>>;

/** Validates the form; on failure returns the first message for each field. */
export function validateLogin(
  values: LoginInput,
): { success: true; data: LoginInput } | { success: false; errors: LoginFieldErrors } {
  const result = loginSchema.safeParse(values);
  if (result.success) return { success: true, data: result.data };
  const errors: LoginFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as LoginField;
    errors[field] ??= issue.message;
  }
  return { success: false, errors };
}
