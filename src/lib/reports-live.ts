import { WSO2_SOURCE_LABELS, type Wso2Source } from "@/config/wso2-sources";
import { sourceRows } from "@/lib/overview";
import type { AllAdvancedTotals } from "@/types/api";

/** One WSO2 source in a report: real counts and amounts, against the previous period. */
export interface LiveSourceRow {
  source: string;
  name: string;
  transactionCount: number;
  totalValue: number;
  /** Fraction change in transaction count; null when the previous period had none. */
  change: number | null;
  /** Fraction change in amount; null when the previous period had none. */
  amountChange: number | null;
}

/** (current - previous) / previous, or null when there is nothing to compare with. */
export function fractionChange(current: number, previous: number | undefined): number | null {
  return previous ? (current - previous) / previous : null;
}

/**
 * Per-source rows for the selected source ("all" gives every source with traffic
 * in either period), busiest first.
 */
export function buildLiveSourceRows(
  current: AllAdvancedTotals | undefined,
  previous: AllAdvancedTotals | undefined,
  source: Wso2Source,
): LiveSourceRow[] {
  const previousBySource = new Map(sourceRows(previous).map((row) => [row.source, row]));

  return sourceRows(current)
    .filter((row) => (source === "all" ? true : row.source === source))
    .map((row) => {
      const before = previousBySource.get(row.source);
      return {
        source: row.source,
        name: WSO2_SOURCE_LABELS[row.source],
        transactionCount: row.totalTransactions,
        totalValue: row.totalAmount,
        change: fractionChange(row.totalTransactions, before?.totalTransactions),
        amountChange: fractionChange(row.totalAmount, before?.totalAmount),
      };
    })
    .filter((row) => source !== "all" || row.transactionCount > 0 || row.change !== null)
    .sort((a, b) => b.transactionCount - a.transactionCount);
}
