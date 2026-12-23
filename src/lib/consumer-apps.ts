import type { AppKind } from "@/config/app-kinds";
import { WSO2_SOURCE_DESCRIPTIONS, WSO2_SOURCE_LABELS, type Wso2ChannelSource } from "@/config/wso2-sources";
import { eachDay, type DateRange } from "@/lib/date";
import type { DailyTransactionTotals } from "@/types/api";
import type { ChannelInfo } from "@/types/channels";

/** One consumer app: a WSO2 source with its saved details and its totals over a range. */
export interface ConsumerApp {
  source: Wso2ChannelSource;
  name: string;
  description: string;
  kind: AppKind | null;
  businessOwner: string | null;
  count: number;
  amount: number;
  /** This app's part of the total amount across all apps, 0 to 1. */
  share: number;
  /** Transactions per day, oldest first, one entry per day of the range (0 for missing days). */
  daily: number[];
  busiestDay: { date: string; count: number } | null;
  /** False until the source's daily data has loaded. */
  loaded: boolean;
}

/**
 * Builds the consumer app list from each source's daily totals and saved
 * channel details, biggest amount first.
 */
export function buildConsumerApps(
  bySource: { source: Wso2ChannelSource; data: DailyTransactionTotals | undefined }[],
  range: DateRange,
  info: Record<string, ChannelInfo> | undefined,
): ConsumerApp[] {
  const days = eachDay(range.from, range.to);
  const apps = bySource.map(({ source, data }) => {
    const daily = days.map((day) => data?.[day]?.totalTransactions ?? 0);
    const amount = days.reduce((sum, day) => sum + (data?.[day]?.totalAmount ?? 0), 0);
    const count = daily.reduce((sum, n) => sum + n, 0);
    const peak = daily.reduce((best, n, i) => (n > daily[best] ? i : best), 0);
    const saved = info?.[source];
    return {
      source,
      name: WSO2_SOURCE_LABELS[source],
      description: saved?.description || WSO2_SOURCE_DESCRIPTIONS[source],
      kind: saved?.appKind ?? null,
      businessOwner: saved?.businessOwner || null,
      count,
      amount,
      share: 0,
      daily,
      busiestDay: count > 0 ? { date: days[peak], count: daily[peak] } : null,
      loaded: data !== undefined,
    };
  });
  const total = apps.reduce((sum, app) => sum + app.amount, 0);
  for (const app of apps) app.share = total > 0 ? app.amount / total : 0;
  return apps.sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
}
