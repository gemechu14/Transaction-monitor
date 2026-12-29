import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  addRequestComment,
  advanceRequest,
  createRequest,
  deleteRequestFile,
  getBoard,
  getRequest,
  listRequests,
  moveRequest,
  saveRequestIntake,
  tickRequestCheck,
  uploadRequestFile,
  setRequestApis,
  suggestOwners,
  updateRequest,
} from "@/lib/api/integration";
import { queryKeys } from "@/lib/query-keys";
import type {
  AdvanceRequestPayload,
  BoardColumn,
  FileKind,
  NewRequestPayload,
  RequestEditPayload,
  RequestIntake,
  RequestListParams,
} from "@/types/integration";
import type { OwnerSuggestionParams } from "@/types/suggestions";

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

/** The manager's edit to what was asked. */
export function useUpdateRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RequestEditPayload }) => updateRequest(id, payload),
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

/** Requests and the team's workload both change when a request is assigned or moved. */
function useRefreshAfterMove() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.requestsAll() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.teamAll() }),
    ]);
}

/** Moves a request on; refreshes the queue, the board and workload afterwards. */
export function useAdvanceRequest(id: string) {
  const refresh = useRefreshAfterMove();
  return useMutation({
    mutationFn: (payload: AdvanceRequestPayload) => advanceRequest(id, payload),
    onSettled: refresh,
  });
}

/** The project board: assigned requests by delivery stage. */
export function useBoard() {
  return useQuery({ queryKey: queryKeys.board(), queryFn: getBoard, staleTime: 15_000 });
}

/** Drags a card; the request moves to that column's stage. */
export function useMoveRequest() {
  const refresh = useRefreshAfterMove();
  return useMutation({
    mutationFn: ({ id, column }: { id: string; column: BoardColumn }) => moveRequest(id, column),
    onSettled: refresh,
  });
}

/** Who should own a request; follows the hours and date typed in the assign form. */
export function useOwnerSuggestions(params: OwnerSuggestionParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.ownerSuggestions(params),
    queryFn: () => suggestOwners(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

/** Changes a request's APIs; the catalog lists which requests each API belongs to, so it refreshes too. */
export function useSetRequestApis(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (apiIds: string[]) => setRequestApis(id, apiIds),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.requestsAll() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.apiCatalog() }),
      ]),
  });
}

export function useSaveRequestIntake(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (intake: RequestIntake) => saveRequestIntake(id, intake),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.requestsAll() }),
  });
}

export function useTickRequestCheck(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { key: string; done: boolean; note?: string }) => tickRequestCheck(id, payload),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.request(id) }),
  });
}

export function useUploadRequestFile(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ file, kind }: { file: File; kind: FileKind }) => uploadRequestFile(id, file, kind),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.request(id) }),
  });
}

export function useDeleteRequestFile(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fileId: string) => deleteRequestFile(id, fileId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.request(id) }),
  });
}

export function useAddRequestComment(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => addRequestComment(id, text),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.request(id) }),
  });
}
