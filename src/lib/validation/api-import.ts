import { z } from "zod";

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

/** The filled-in template: one Excel file, or a CSV for each of its two sheets. */
const importFilesSchema = z
  .array(z.instanceof(File))
  .min(1, "Choose a file.")
  .refine((files) => files.every((f) => /\.(xlsx|csv)$/i.test(f.name)), "Choose an Excel (.xlsx) or CSV file. Save older .xls files as .xlsx first.")
  .refine((files) => files.length === 1 || (files.length === 2 && files.every((f) => /\.csv$/i.test(f.name))), "Choose one Excel file, or two CSV files: APIs and Endpoints.")
  .refine((files) => files.every((f) => f.size > 0), "The file is empty.")
  .refine((files) => files.every((f) => f.size <= MAX_IMPORT_BYTES), "The file can be up to 5 MB.");

export function validateImportFiles(files: File[]): { files: File[] } | { error: string } {
  const result = importFilesSchema.safeParse(files);
  return result.success ? { files: result.data } : { error: result.error.issues[0].message };
}
