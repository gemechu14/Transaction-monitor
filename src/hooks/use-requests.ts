import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { addRequestComment, advanceRequest, createRequest, getRequest, listRequests } from "@/lib/api/integration";
import { queryKeys } from "@/lib/query-keys";
import type { AdvanceRequestPayload, NewRequestPayload, RequestListParams } from "@/types/integration";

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

/** One request, or nothing while `id` is null. */
export function useRequest(id: string | null) {
  return useQuery({
    queryKey: queryKeys.request(id ?? ""),
    queryFn: () => getRequest(id ?? ""),
    enabled: !!id,
  });
}

/** Moves a request on; refreshes the queue and the request afterwards. */
export function useAdvanceRequest(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdvanceRequestPayload) => advanceRequest(id, payload),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.requestsAll() }),
  });
}

export function useAddRequestComment(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => addRequestComment(id, text),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.request(id) }),
  });
}
