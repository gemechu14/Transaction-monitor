import type { HubSettings } from "@/lib/validation/hub-settings";

export type { HubModule, HubSettings, SettingsSection } from "@/lib/validation/hub-settings";

export interface HubSettingsResponse {
  settings: HubSettings;
  canEdit: boolean;
}
