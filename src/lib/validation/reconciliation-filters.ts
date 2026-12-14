import { z } from "zod";

import { CHANNELS, type ChannelId } from "@/config/channels";

/** Anything invalid in the URL falls back to "no filter" instead of throwing. */
const reconciliationFiltersSchema = z.object({
  state: z.enum(["review", "reconciled"]).optional().catch(undefined),
  /** The channel open in the detail panel. */
  channel: z
    .custom<ChannelId>((v) => typeof v === "string" && v in CHANNELS)
    .optional()
    .catch(undefined),
});

export type ReconciliationFilters = z.infer<typeof reconciliationFiltersSchema>;

/** Reads the reconciliation filters from URL search params. Never throws. */
export function parseReconciliationFilters(params: URLSearchParams): ReconciliationFilters {
  return reconciliationFiltersSchema.parse({
    state: params.get("state") ?? undefined,
    channel: params.get("channel") ?? undefined,
  });
}
