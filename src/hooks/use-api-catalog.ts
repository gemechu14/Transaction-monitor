import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createApi, deleteApi, getApi, listApis, listApprovals, reviewChange, saveApiDocs, updateApi } from "@/lib/api/integration";
import { queryKeys } from "@/lib/query-keys";
import type { ApiDocsPayload, ApiPayload, ApiSaveResult } from "@/types/integration";

export function useApiCatalog() {
  return useQuery({ queryKey: queryKeys.apiCatalog(), queryFn: listApis, staleTime: 30_000 });
}

/** Adds an API when `id` is missing, else saves the changes to it. */
export function useSaveApi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload, requestId }: { id?: string; payload: ApiPayload; requestId?: string | null }): Promise<ApiSaveResult> =>
      id ? updateApi(id, payload) : createApi({ ...payload, requestId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.apiCatalog() }),
  });
}

export function useApi(id: string) {
  return useQuery({ queryKey: queryKeys.apiDetail(id), queryFn: () => getApi(id) });
}

/** Saves an API's purpose and endpoints, then refreshes the catalog and the API. */
export function useSaveApiDocs(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ApiDocsPayload) => saveApiDocs(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.apiCatalog() }),
  });
}

/** Deletes an API, or asks the manager to. */
export function useDeleteApi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteApi(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.apiCatalog() }),
  });
}

/** Members' changes waiting for the manager, and the last month's decisions. */
export function useApprovals() {
  return useQuery({ queryKey: queryKeys.approvals(), queryFn: listApprovals, staleTime: 15_000 });
}

/** The manager approves or rejects a change; an approved one changes the catalog. */
export function useReviewChange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision, note }: { id: string; decision: "approve" | "reject"; note: string }) => reviewChange(id, decision, note),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.apiCatalog() }),
  });
}
