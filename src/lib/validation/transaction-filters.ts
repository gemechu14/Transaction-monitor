import { z } from "zod";

import { PAGE_SIZE_OPTIONS } from "@/components/data-table/data-table-pagination";
import { CHANNELS, type ChannelId } from "@/config/channels";
import { STATUS_CONFIG, type TransactionStatus } from "@/config/status";

export const LEDGER_DEFAULT_PAGE_SIZE = 20;

const AMOUNT_PATTERN = /^\d+(\.\d+)?$/;

/** Anything invalid in the URL falls back to "no filter" instead of throwing. */
const ledgerFiltersSchema = z.object({
  status: z
    .custom<TransactionStatus>((v) => typeof v === "string" && v in STATUS_CONFIG)
    .optional()
    .catch(undefined),
  channel: z
    .custom<ChannelId>((v) => typeof v === "string" && v in CHANNELS)
    .optional()
    .catch(undefined),
  direction: z.enum(["in", "out"]).optional().catch(undefined),
  q: z.string().max(100).optional().catch(undefined),
  min: z.string().regex(AMOUNT_PATTERN).transform(Number).optional().catch(undefined),
  max: z.string().regex(AMOUNT_PATTERN).transform(Number).optional().catch(undefined),
  /** Which ledger view is shown. */
  tab: z.enum(["all", "failures"]).catch("all"),
  /** The transaction open in the detail panel. */
  tx: z.string().max(40).optional().catch(undefined),
  page: z.coerce.number().int().min(1).catch(1),
  size: z.coerce
    .number()
    .int()
    .refine((v) => PAGE_SIZE_OPTIONS.includes(v))
    .catch(LEDGER_DEFAULT_PAGE_SIZE),
});

export type LedgerFilters = z.infer<typeof ledgerFiltersSchema>;

/** Reads the ledger filters from URL search params. Never throws. */
export function parseLedgerFilters(params: URLSearchParams): LedgerFilters {
  return ledgerFiltersSchema.parse({
    status: params.get("status") ?? undefined,
    channel: params.get("channel") ?? undefined,
    direction: params.get("direction") ?? undefined,
    q: params.get("q") ?? undefined,
    min: params.get("min") ?? undefined,
    max: params.get("max") ?? undefined,
    tab: params.get("tab") ?? undefined,
    tx: params.get("tx") ?? undefined,
    page: params.get("page") ?? undefined,
    size: params.get("size") ?? undefined,
  });
}
