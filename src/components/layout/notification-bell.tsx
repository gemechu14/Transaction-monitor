"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRightLeft,
  Bell,
  CalendarClock,
  CheckCheck,
  CircleCheckBig,
  Clock,
  Inbox,
  MessageSquare,
  MessagesSquare,
  UserCheck,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useMarkNotificationsRead, useMe, useNotifications } from "@/hooks";
import { formatDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { HubNotification, NotificationKind } from "@/types/notifications";

const ICONS: Record<NotificationKind, LucideIcon> = {
  REQUEST_NEW: Inbox,
  REQUEST_ASSIGNED: UserCheck,
  REQUEST_MOVED: ArrowRightLeft,
  REQUEST_COMMENT: MessageSquare,
  CHANGE_WAITING: Clock,
  CHANGE_DECIDED: CircleCheckBig,
  CHANGE_COMMENT: MessagesSquare,
  API_DUE: CalendarClock,
};

/** Roles that work in the integration hub, and so get notifications. */
const ROLES_WITH_BELL = new Set(["ADMIN", "USER", "DIRECTOR"]);

/** "Just now", "5 min ago", "3 h ago", then the date and time in Addis Ababa. */
function when(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`;
  return formatDateTime(iso);
}

function Item({ n, onOpen }: { n: HubNotification; onOpen: (n: HubNotification) => void }) {
  const Icon = ICONS[n.kind];
  const unread = !n.readAt;
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(n)}
        className={cn(
          "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/70 focus-visible:bg-muted/70 focus-visible:outline-none",
          unread && "bg-primary-soft/40",
        )}
      >
        <span
          className={cn(
            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
            unread ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground",
          )}
        >
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className={cn("block text-sm leading-snug text-foreground", unread && "font-semibold")}>{n.title}</span>
          {n.body && <span className="line-clamp-2 block text-[13px] leading-snug text-muted-foreground">{n.body}</span>}
          <span className="block text-xs text-muted-foreground">{when(n.createdAt)}</span>
        </span>
        {unread && <span aria-label="Unread" className="mt-2 size-2 shrink-0 rounded-full bg-primary" />}
      </button>
    </li>
  );
}

/**
 * The bell in the top bar: what needs the person's attention, newest first. Each one is
 * also emailed to their Coop address. Opening one marks it read and goes to the request
 * or change it is about.
 */
export function NotificationBell() {
  const me = useMe();
  const show = ROLES_WITH_BELL.has(me.data?.user.role ?? "");
  const query = useNotifications(show);
  const markRead = useMarkNotificationsRead();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  if (!show) return null;
  const unread = query.data?.unread ?? 0;
  const items = query.data?.items ?? [];

  function openItem(n: HubNotification) {
    if (!n.readAt) markRead.mutate([n.id]);
    setOpen(false);
    router.push(n.link);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button variant="ghost" size="icon" className="relative" />}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      >
        <Bell className="size-[18px]" />
        {unread > 0 && (
          // A red dot on the bell while anything is unread, with the count, gently pulsing to draw the eye.
          <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px]">
            <span aria-hidden className="absolute inset-0 rounded-full bg-destructive opacity-60 motion-safe:animate-ping" />
            <span className="relative flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white ring-2 ring-background">
              {unread > 99 ? "99+" : unread}
            </span>
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] gap-0 overflow-hidden p-0">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-foreground">Notifications</p>
            <p className="text-xs text-muted-foreground">{unread ? `${unread} unread` : "You're up to date"}</p>
          </div>
          {unread > 0 && (
            <Button variant="ghost" size="sm" className="text-primary" onClick={() => markRead.mutate(undefined)}>
              <CheckCheck data-icon="inline-start" />
              Mark all read
            </Button>
          )}
        </div>
        {query.isPending ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">Loading…</p>
        ) : query.error && !query.data ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">Notifications couldn&apos;t load. They&apos;ll try again in a minute.</p>
        ) : items.length ? (
          <ul className="max-h-[min(28rem,70dvh)] divide-y divide-border overflow-y-auto">
            {items.map((n) => (
              <Item key={n.id} n={n} onOpen={openItem} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Bell className="size-5" />
            </span>
            <p className="text-sm font-medium text-foreground">Nothing yet</p>
            <p className="text-xs text-muted-foreground">New requests, assignments, comments, approvals and API due dates that concern you show here, and are emailed to you.</p>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
