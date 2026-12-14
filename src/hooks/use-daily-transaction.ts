import { useQueries, useQuery } from "@tanstack/react-query";

import { DEFAULT_POLL_INTERVAL_MS } from "@/config/query";
import { isPlaceholderSource, WSO2_CHANNEL_SOURCES, type Wso2ChannelSource } from "@/config/wso2-sources";
import { getDailyTransaction } from "@/lib/api/dashboard";
import { queryKeys } from "@/lib/query-keys";
import type { DailyTransactionParams, DailyTransactionTotals } from "@/types/api";

/** Live per-day transaction counts and amounts from WSO2 over a date range. */
export function useDailyTransaction(params: DailyTransactionParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.dailyTransaction(params),
    queryFn: () => getDailyTransaction(params),
    refetchInterval: DEFAULT_POLL_INTERVAL_MS,
    enabled: options.enabled,
  });
}

/** Sources WSO2 actually reports (placeholders are always zero, so they are skipped). */
const REPORTED_SOURCES = WSO2_CHANNEL_SOURCES.filter((source) => !isPlaceholderSource(source));

/**
 * Daily totals for every reported source over one range: one request per source,
 * sharing the cache with `useDailyTransaction`.
 */
export function useDailyTransactionsBySource(range: { from: string; to: string }) {
  return useQueries({
    queries: REPORTED_SOURCES.map((source) => {
      const params = { startDate: range.from, endDate: range.to, source };
      return {
        queryKey: queryKeys.dailyTransaction(params),
        queryFn: () => getDailyTransaction(params),
        refetchInterval: DEFAULT_POLL_INTERVAL_MS,
      };
    }),
    combine: (results) => ({
      bySource: REPORTED_SOURCES.map((source, index) => ({
        source: source as Wso2ChannelSource,
        data: results[index]?.data as DailyTransactionTotals | undefined,
      })),
      isPending: results.some((result) => result.isPending),
      isFetching: results.some((result) => result.isFetching),
      error: results.find((result) => result.error)?.error ?? null,
      refetchFailed: () => {
        for (const result of results) if (result.error) void result.refetch();
      },
    }),
  });
}
