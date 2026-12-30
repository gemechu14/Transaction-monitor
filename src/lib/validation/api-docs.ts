import { z } from "zod";

import type { ApiDocsPayload } from "@/types/integration";

export const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

/** Text that starts like JSON must parse as JSON. */
const jsonIfItLooksLikeIt = (label: string) =>
  z
    .string()
    .max(20_000, `Keep the ${label} under 20,000 characters.`)
    .refine((text) => {
      if (!/^\s*[[{]/.test(text)) return true;
      try {
        JSON.parse(text);
        return true;
      } catch {
        return false;
      }
    }, `The ${label} isn't valid JSON.`);

const headerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name each header, or remove the empty row.")
    .max(100)
    .regex(/^[A-Za-z0-9!#$%&'*+.^_`|~-]+$/, "A header name has no spaces, e.g. X-Request-Id."),
  value: z.string().trim().max(500),
  required: z.boolean(),
  description: z.string().trim().max(200, "Keep header notes under 200 characters."),
});

export const endpointSchema = z.object({
  method: z.enum(HTTP_METHODS),
  path: z
    .string()
    .trim()
    .max(200)
    .regex(/^\/[A-Za-z0-9\-_/{}.:]*$/, "Start each path with / and use letters, numbers, - _ . : and {name}."),
  summary: z.string().trim().min(3, "Say what each endpoint does.").max(200),
  headers: z.array(headerSchema).max(30),
  requestBody: jsonIfItLooksLikeIt("request example"),
  responseStatus: z
    .string()
    .trim()
    .regex(/^[1-5]\d\d$/, "Use an HTTP status such as 200.")
    .transform(Number),
  responseBody: jsonIfItLooksLikeIt("response example"),
});

/** The docs editor. Same rules as the backend, plus a JSON check on the examples. */
export const apiDocsSchema = z
  .object({
    description: z.string().trim().max(2000, "Keep the description under 2,000 characters."),
    endpoints: z.array(endpointSchema).max(50, "At most 50 endpoints."),
  })
  .refine(
    (d) => new Set(d.endpoints.map((e) => `${e.method} ${e.path}`)).size === d.endpoints.length,
    "Each method and path can be listed once.",
  );

export type ApiDocsForm = z.input<typeof apiDocsSchema>;
export type EndpointForm = ApiDocsForm["endpoints"][number];

export function validateApiDocs(form: ApiDocsForm): { success: true; data: ApiDocsPayload } | { success: false; message: string; endpoint?: number } {
  const result = apiDocsSchema.safeParse(form);
  if (result.success) return { success: true, data: result.data };
  const issue = result.error.issues[0];
  const endpoint = issue.path[0] === "endpoints" && typeof issue.path[1] === "number" ? issue.path[1] : undefined;
  return { success: false, message: endpoint === undefined ? issue.message : `Endpoint ${endpoint + 1}: ${issue.message}`, endpoint };
}
