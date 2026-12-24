import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { listNotifications, markNotificationsRead, setNotificationEmails } from "@/lib/api/notifications";
import { queryKeys } from "@/lib/query-keys";
import type { NotificationsResponse } from "@/types/notifications";

/** Checks for new notifications every minute, and when the tab comes back into view. */
export function useNotifications(enabled = true) {
  return useQuery({
    queryKey: queryKeys.notifications(),
    queryFn: listNotifications,
    enabled,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids?: string[]) => markNotificationsRead(ids),
    // Shows them read straight away; the next check confirms it.
    onMutate: (ids) => {
      const now = new Date().toISOString();
      queryClient.setQueryData<NotificationsResponse>(queryKeys.notifications(), (data) => {
        if (!data) return data;
        const items = data.items.map((n) => (!n.readAt && (!ids || ids.includes(n.id)) ? { ...n, readAt: now } : n));
        const marked = data.items.filter((n) => !n.readAt).length - items.filter((n) => !n.readAt).length;
        return { ...data, items, unread: Math.max(0, data.unread - marked) };
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications() }),
  });
}

export function useSetNotificationEmails() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setNotificationEmails,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications() }),
  });
}
