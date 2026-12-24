import { z } from "zod";

import type { FileKind } from "@/types/integration";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** The extensions the backend accepts. */
export const FILE_EXTENSIONS = [
  "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "png", "jpg", "jpeg",
  "txt", "md", "csv", "json", "yaml", "yml", "xml", "wsdl", "drawio", "zip",
];

const extensionOf = (name: string) => /\.([a-z0-9]{1,8})$/i.exec(name)?.[1]?.toLowerCase() ?? "";

/** A file chosen to attach. Same rules as the backend. */
export const requestFileSchema = z.object({
  kind: z.enum(["PROPOSAL", "REQUIREMENTS", "SYSTEM_FLOW", "API_DOCS", "OTHER"], { message: "Say what the file is." }),
  file: z
    .instanceof(File, { message: "Choose a file." })
    .refine((f) => f.size > 0, "The file is empty.")
    .refine((f) => f.size <= MAX_FILE_BYTES, "Files can be up to 10 MB.")
    .refine((f) => FILE_EXTENSIONS.includes(extensionOf(f.name)), "Attach a PDF, Office, image, text, OpenAPI, WSDL, draw.io or zip file."),
});

export function validateRequestFile(input: { kind: string; file: File | null }): { file: File; kind: FileKind } | { error: string } {
  const result = requestFileSchema.safeParse(input);
  return result.success ? result.data : { error: result.error.issues[0].message };
}
