import { AlarmClock, AlertTriangle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatMinutes } from "@/config/incidents";
import { formatDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { SlaClock } from "@/types/sla";

/** Within the last quarter of the allowed time, the clock turns amber. */
const SOON = 0.25;

/** "Triage due in 3 h", or "Triage late by 2 h" once the SLA is missed. */
export function SlaBadge({ clock, className }: { clock: SlaClock | null; className?: string }) {
  if (!clock) return null;
  const title = `${clock.label} due ${formatDateTime(clock.dueAt)}`;
  if (clock.breached) {
    return (
      <Badge variant="destructive" title={title} className={cn("border border-status-failed/30", className)}>
        <AlertTriangle data-icon="inline-start" />
        {clock.label} late by {formatMinutes(-clock.minutesLeft)}
      </Badge>
    );
  }
  const soon = clock.minutesLeft <= clock.limitMinutes * SOON;
  return (
    <Badge
      variant="secondary"
      title={title}
      className={cn(soon ? "bg-status-pending/15 text-amber-700 dark:text-status-pending" : "bg-muted text-muted-foreground", className)}
    >
      <AlarmClock data-icon="inline-start" />
      {clock.label} due in {formatMinutes(clock.minutesLeft)}
    </Badge>
  );
}
