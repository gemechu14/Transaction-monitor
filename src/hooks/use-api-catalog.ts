import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  addApprovalComment,
  createApi,
  deleteApi,
  getApi,
  getApproval,
  importApis,
  listApis,
  listApprovals,
  reviewChange,
  saveApiDocs,
  updateApi,
} from "@/lib/api/integration";
import { queryKeys } from "@/lib/query-keys";
import type { ApiDocsPayload, ApiPayload, ApiSaveResult } from "@/types/integration";

export function useApiCatalog() {
  return useQuery({ queryKey: queryKeys.apiCatalog(), queryFn: listApis, staleTime: 30_000 });
}

/** Adds an API when `id` is missing, else saves the changes to it. */
export function useSaveApi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
      requestId,
      reason,
    }: {
      id?: string;
      payload: ApiPayload;
      requestId?: string | null;
      /** Needed for an edit. */
      reason?: string;
    }): Promise<ApiSaveResult> => (id ? updateApi(id, { ...payload, reason: reason ?? "" }) : createApi({ ...payload, requestId })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.apiCatalog() }),
  });
}

/** Adds every API read from an import file. */
export function useImportApis() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: importApis,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.apiCatalog() }),
  });
}

/** Changes some of an API's fields, with the reason every change needs. */
export function useUpdateApi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload, reason }: { id: string; payload: Partial<ApiPayload>; reason: string }): Promise<ApiSaveResult> =>
      updateApi(id, { ...payload, reason }),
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
    mutationFn: (payload: ApiDocsPayload & { reason: string }) => saveApiDocs(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.apiCatalog() }),
  });
}

/** Deletes an API, or asks the manager to. */
export function useDeleteApi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => deleteApi(id, reason),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.apiCatalog() }),
  });
}

/** Members' changes waiting for the manager, and the last month's decisions. */
export function useApprovals() {
  return useQuery({ queryKey: queryKeys.approvals(), queryFn: listApprovals, staleTime: 15_000 });
}

/** One change with its before and after, reason and comments. */
export function useApproval(id: string) {
  return useQuery({ queryKey: queryKeys.approval(id), queryFn: () => getApproval(id), staleTime: 10_000 });
}

export function useAddApprovalComment(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => addApprovalComment(id, text),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.approvals() }),
  });
}

/** The manager approves or rejects a change; an approved one changes the catalog. */
export function useReviewChange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision, note }: { id: string; decision: "approve" | "reject"; note: string }) => reviewChange(id, decision, note),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.apiCatalog() }),
  });
}
