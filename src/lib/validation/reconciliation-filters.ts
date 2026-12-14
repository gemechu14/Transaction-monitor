import { z } from "zod";

/** Anything invalid in the URL falls back to "no filter" instead of throwing. */
const reconciliationFiltersSchema = z.object({
  state: z.enum(["review", "reconciled"]).optional().catch(undefined),
});

export type ReconciliationFilters = z.infer<typeof reconciliationFiltersSchema>;

/** Reads the reconciliation filters from URL search params. Never throws. */
export function parseReconciliationFilters(params: URLSearchParams): ReconciliationFilters {
  return reconciliationFiltersSchema.parse({
    state: params.get("state") ?? undefined,
  });
}
