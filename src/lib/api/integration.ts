import { AUTH_API_BASE_URL, AuthApiError, authFetch } from "@/lib/api/auth-client";
import type { OwnerSuggestionParams, Suggestion } from "@/types/suggestions";
import type {
  AdvanceRequestPayload,
  ApiCatalogResponse,
  ApiDetailResponse,
  ApiDocsPayload,
  ApiDocsSaveResult,
  ApiImportPayload,
  ApiImportResult,
  ApiPayload,
  ApiSaveResult,
  ApprovalDetailResponse,
  ApprovalsResponse,
  BoardColumn,
  BoardResponse,
  CatalogApi,
  FileKind,
  NewRequestPayload,
  RequestDetailResponse,
  RequestEditPayload,
  RequestIntake,
  RequestListParams,
  RequestListResponse,
} from "@/types/integration";

/** Every API in the catalog, with the people who can own one. */
export function listApis(): Promise<ApiCatalogResponse> {
  return authFetch("/api/apis");
}

/** One API with its docs and the requests about it. */
export function getApi(id: string): Promise<ApiDetailResponse> {
  return authFetch(`/api/apis/${encodeURIComponent(id)}`);
}

/** The manager or the API's owner. */
export function saveApiDocs(id: string, payload: ApiDocsPayload & { reason: string }): Promise<ApiDocsSaveResult> {
  return authFetch(`/api/apis/${encodeURIComponent(id)}/docs`, { method: "PUT", body: JSON.stringify(payload) });
}

/** Admin only. */
/** Adds an API; a member's is theirs, and may go under one of their projects. */
export function createApi(payload: ApiPayload & { requestId?: string | null }): Promise<{ api: CatalogApi }> {
  return authFetch("/api/apis", { method: "POST", body: JSON.stringify(payload) });
}

/** Adds many APIs with their endpoints, all or none; a member's are theirs. */
export function importApis(apis: ApiImportPayload[]): Promise<ApiImportResult> {
  return authFetch("/api/apis/import", { method: "POST", body: JSON.stringify({ apis }) });
}

/** Admin only. Sends only the fields to change. */
/** The manager's edit applies; a member's waits for approval. */
export function updateApi(id: string, payload: Partial<ApiPayload> & { reason: string }): Promise<ApiSaveResult> {
  return authFetch(`/api/apis/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(payload) });
}

/** The manager's delete applies; a member's waits for approval. */
export function deleteApi(id: string, reason: string): Promise<{ ok: true; pending?: undefined } | { pending: true; changeId: string }> {
  return authFetch(`/api/apis/${encodeURIComponent(id)}`, { method: "DELETE", body: JSON.stringify({ reason }) });
}

export function listApprovals(): Promise<ApprovalsResponse> {
  return authFetch("/api/approvals");
}

/** One change with the API before and after, its reason and the conversation. */
export function getApproval(id: string): Promise<ApprovalDetailResponse> {
  return authFetch(`/api/approvals/${encodeURIComponent(id)}`);
}

export function addApprovalComment(id: string, text: string): Promise<{ id: string }> {
  return authFetch(`/api/approvals/${encodeURIComponent(id)}/comments`, { method: "POST", body: JSON.stringify({ text }) });
}

export function reviewChange(id: string, decision: "approve" | "reject", note: string): Promise<{ status: string }> {
  return authFetch(`/api/approvals/${encodeURIComponent(id)}`, { method: "POST", body: JSON.stringify({ decision, note }) });
}

/** The request queue. Counts cover the type and "mine" filters but every stage. */
export function listRequests(params: RequestListParams = {}): Promise<RequestListResponse> {
  const search = new URLSearchParams();
  if (params.stage?.length) search.set("stage", params.stage.join(","));
  if (params.type?.length) search.set("type", params.type.join(","));
  if (params.mine) search.set("mine", "1");
  const query = search.toString();
  return authFetch(`/api/requests${query ? `?${query}` : ""}`);
}

export function createRequest(payload: NewRequestPayload): Promise<{ id: string }> {
  return authFetch("/api/requests", { method: "POST", body: JSON.stringify(payload) });
}

/** The manager changes what was asked, before development starts. */
export function updateRequest(id: string, payload: RequestEditPayload): Promise<{ id: string; changed: string[] }> {
  return authFetch(`/api/requests/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(payload) });
}

/** One request by its "REQ-101" id, with the actions open to the signed-in user. */
export function getRequest(id: string): Promise<RequestDetailResponse> {
  return authFetch(`/api/requests/${encodeURIComponent(id)}`);
}

/** Takes one action on a request, moving it to its next stage. */
export function advanceRequest(id: string, payload: AdvanceRequestPayload): Promise<{ stage: string }> {
  return authFetch(`/api/requests/${encodeURIComponent(id)}/advance`, { method: "POST", body: JSON.stringify(payload) });
}

/** Fills in or fixes an API request's integration details. */
export function saveRequestIntake(id: string, intake: RequestIntake): Promise<{ intake: RequestIntake }> {
  return authFetch(`/api/requests/${encodeURIComponent(id)}/intake`, { method: "PUT", body: JSON.stringify(intake) });
}

/** Ticks or unticks one gate check, with an optional note such as a ticket number. */
export function tickRequestCheck(id: string, payload: { key: string; done: boolean; note?: string }): Promise<{ key: string; done: boolean }> {
  return authFetch(`/api/requests/${encodeURIComponent(id)}/checks`, { method: "PUT", body: JSON.stringify(payload) });
}

/** Attaches a document to a request. Sent as a form, so not through authFetch's JSON. */
export async function uploadRequestFile(id: string, file: File, kind: FileKind): Promise<{ id: string }> {
  const form = new FormData();
  form.set("file", file);
  form.set("kind", kind);
  const response = await fetch(`${AUTH_API_BASE_URL}/api/requests/${encodeURIComponent(id)}/files`, {
    method: "POST",
    body: form,
    credentials: "include",
    cache: "no-store",
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new AuthApiError(body?.error ?? response.statusText, response.status);
  return body;
}

/** Where a request's file downloads from; the session cookie goes with the link. */
export const requestFileUrl = (id: string, fileId: string) =>
  `${AUTH_API_BASE_URL}/api/requests/${encodeURIComponent(id)}/files/${encodeURIComponent(fileId)}`;

export function deleteRequestFile(id: string, fileId: string): Promise<{ ok: true }> {
  return authFetch(`/api/requests/${encodeURIComponent(id)}/files/${encodeURIComponent(fileId)}`, { method: "DELETE" });
}

/** Sets the catalog APIs a request covers. */
export function setRequestApis(id: string, apiIds: string[]): Promise<{ apiIds: string[] }> {
  return authFetch(`/api/requests/${encodeURIComponent(id)}/apis`, { method: "PUT", body: JSON.stringify({ apiIds }) });
}

export function addRequestComment(id: string, text: string): Promise<{ id: string }> {
  return authFetch(`/api/requests/${encodeURIComponent(id)}/comments`, { method: "POST", body: JSON.stringify({ text }) });
}

/** Assigned requests by delivery stage. */
export function getBoard(): Promise<BoardResponse> {
  return authFetch("/api/requests/board");
}

/** Moves a request's card, which moves the request to that column's stage. */
export function moveRequest(id: string, column: BoardColumn): Promise<{ stage: string }> {
  return authFetch(`/api/requests/${encodeURIComponent(id)}/move`, { method: "POST", body: JSON.stringify({ column }) });
}

/** The team ranked to own a request, with the reasons for each place. */
export function suggestOwners({ requestId, ...params }: OwnerSuggestionParams): Promise<{ suggestions: Suggestion[] }> {
  const search = new URLSearchParams(
    Object.entries(params).flatMap(([k, v]) => (v === undefined || v === "" ? [] : [[k, String(v)]])),
  ).toString();
  return authFetch(`/api/requests/${encodeURIComponent(requestId)}/suggestions${search ? `?${search}` : ""}`);
}
