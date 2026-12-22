import { authFetch } from "@/lib/api/auth-client";
import type { HubSettings, HubSettingsResponse } from "@/types/settings";

/** Managers get every setting; everyone else only branding, but this client is used on the Settings page. */
export function getHubSettings(): Promise<HubSettingsResponse> {
  return authFetch("/api/settings");
}

/** Saves one or more whole sections. */
export function saveHubSettings(patch: Partial<HubSettings>): Promise<HubSettingsResponse> {
  return authFetch("/api/settings", { method: "PATCH", body: JSON.stringify(patch) });
}
