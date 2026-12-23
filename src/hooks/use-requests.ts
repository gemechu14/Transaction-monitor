import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createRequest, listRequests } from "@/lib/api/integration";
import { queryKeys } from "@/lib/query-keys";
import type { NewRequestPayload, RequestListParams } from "@/types/integration";

/** The request queue; keeps showing the last list while a new filter loads. */
export function useRequests(params: RequestListParams) {
  return useQuery({
    queryKey: queryKeys.requests(params),
    queryFn: () => listRequests(params),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

export function useCreateRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: NewRequestPayload) => createRequest(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.requestsAll() }),
  });
}
