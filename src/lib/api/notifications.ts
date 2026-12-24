import { authFetch } from "@/lib/api/auth-client";
import type { NotificationsResponse } from "@/types/notifications";

/** The caller's latest notifications and how many are unread. */
export function listNotifications(): Promise<NotificationsResponse> {
  return authFetch("/api/notifications");
}

/** Marks these read, or all of them when `ids` is left out. */
export function markNotificationsRead(ids?: string[]): Promise<{ marked: number }> {
  return authFetch("/api/notifications/read", { method: "POST", body: JSON.stringify(ids ? { ids } : {}) });
}
