import { authFetch } from "@/lib/api/auth-client";
import type { ApiCatalogResponse, ApiPayload, CatalogApi } from "@/types/integration";

/** Every API in the catalog, with the people who can own one. */
export function listApis(): Promise<ApiCatalogResponse> {
  return authFetch("/api/apis");
}

/** Admin only. */
export function createApi(payload: ApiPayload): Promise<{ api: CatalogApi }> {
  return authFetch("/api/admin/apis", { method: "POST", body: JSON.stringify(payload) });
}

/** Admin only. Sends only the fields to change. */
export function updateApi(id: string, payload: Partial<ApiPayload>): Promise<{ api: CatalogApi }> {
  return authFetch(`/api/admin/apis/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
}
