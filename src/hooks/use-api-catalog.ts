import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createApi, listApis, updateApi } from "@/lib/api/integration";
import { queryKeys } from "@/lib/query-keys";
import type { ApiPayload } from "@/types/integration";

export function useApiCatalog() {
  return useQuery({ queryKey: queryKeys.apiCatalog(), queryFn: listApis, staleTime: 30_000 });
}

/** Adds an API when `id` is missing, else saves the changes to it. */
export function useSaveApi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: ApiPayload }) =>
      id ? updateApi(id, payload) : createApi(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.apiCatalog() }),
  });
}
