import { keepPreviousData, useQueries, useQuery } from "@tanstack/react-query";

import { DEFAULT_POLL_INTERVAL_MS } from "@/config/query";
import { STATUS_LIST, type TransactionStatus } from "@/config/status";
import { getTransactions } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/query-keys";
import type { TransactionListParams } from "@/types/api";

export function useTransactions(params: TransactionListParams = {}) {
  return useQuery({
    queryKey: queryKeys.transactions(params),
    queryFn: () => getTransactions(params),
    placeholderData: keepPreviousData,
    refetchInterval: DEFAULT_POLL_INTERVAL_MS,
  });
}

/**
 * How many transactions match the given filters for each status. Uses the list
 * endpoint with one row per page and reads its `total`, so it works on mock and
 * real data without a separate totals endpoint. Any `status` in params is ignored.
 */
export function useTransactionStatusCounts(params: TransactionListParams = {}) {
  return useQueries({
    queries: STATUS_LIST.map(({ id }) => {
      const statusParams = { ...params, status: id, page: 1, pageSize: 1 };
      return {
        queryKey: queryKeys.transactions(statusParams),
        queryFn: () => getTransactions(statusParams),
        placeholderData: keepPreviousData,
        refetchInterval: DEFAULT_POLL_INTERVAL_MS,
      };
    }),
    combine: (results) => ({
      counts: Object.fromEntries(
        STATUS_LIST.map(({ id }, index) => [id, results[index]?.data?.total]),
      ) as Record<TransactionStatus, number | undefined>,
      isLoading: results.some((result) => result.isLoading),
    }),
  });
}

/**
 * One transaction by ID within a date range. There is no single-transaction
 * endpoint yet, so this searches the list endpoint and keeps the exact match.
 * Resolves to `null` when nothing matches.
 */
export function useTransaction(id: string | undefined, range: { from?: string; to?: string }) {
  const params = { ...range, search: id, page: 1, pageSize: 5 };
  return useQuery({
    queryKey: queryKeys.transaction(id, { from: range.from, to: range.to }),
    queryFn: async () => {
      const result = await getTransactions(params);
      return result.data.find((t) => t.id === id) ?? null;
    },
    enabled: Boolean(id),
  });
}
