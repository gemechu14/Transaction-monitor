import { PhoneCall, Plane, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  EXPERIENCE_HINTS,
  EXPERIENCE_SHORT,
  EXPERIENCE_STYLES,
  initials,
  LOAD_BAR,
  LOAD_LABELS,
  loadBand,
  personHue,
} from "@/config/team";
import { ROLE_LABELS } from "@/config/roles";
import { cn } from "@/lib/utils";
import type { ExperienceLevel, Leave } from "@/types/team";

/** Initials on a colour that stays the same for each person. */
export function MemberAvatar({ id, name, size = "md" }: { id: string; name: string; size?: "sm" | "md" }) {
  const hue = personHue(id);
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        size === "sm" ? "size-7 text-[11px]" : "size-9 text-xs",
      )}
      style={{ backgroundColor: `hsl(${hue} 70% 92%)`, color: `hsl(${hue} 55% 32%)` }}
    >
      {initials(name)}
    </span>
  );
}

/** Marks the team's manager; members carry no badge. */
export function ManagerBadge() {
  return (
    <Badge variant="info">
      <ShieldCheck data-icon="inline-start" />
      {ROLE_LABELS.ADMIN}
    </Badge>
  );
}

export function ExperienceBadge({ level }: { level: ExperienceLevel }) {
  return (
    <Badge variant="secondary" title={EXPERIENCE_HINTS[level]} className={cn("gap-1.5", EXPERIENCE_STYLES[level])}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {EXPERIENCE_SHORT[level]}
    </Badge>
  );
}

/** Two-week load as a bar and a percent; amber when busy, red when overbooked. */
export function LoadBar({ load, className }: { load: number | null; className?: string }) {
  const band = loadBand(load);
  const percent = load === null ? null : Math.round(load * 100);
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)} title={LOAD_LABELS[band]}>
      <span className="relative h-2 w-24 overflow-hidden rounded-full bg-primary/15">
        <span
          className={cn("absolute inset-y-0 left-0 rounded-full", LOAD_BAR[band])}
          style={{ width: `${Math.min(100, percent ?? 100)}%` }}
        />
      </span>
      <span className="w-11 text-right text-sm font-semibold text-foreground tabular-nums">
        {percent === null ? "Away" : `${percent}%`}
      </span>
    </span>
  );
}

export function OnCallBadge() {
  return (
    <Badge variant="secondary" className="bg-primary-soft text-primary-strong">
      <PhoneCall data-icon="inline-start" />
      On call
    </Badge>
  );
}

export function AwayBadge({ leave }: { leave: Leave }) {
  return (
    <Badge variant="secondary" title={`${leave.type}, ${leave.from} to ${leave.to}`}>
      <Plane data-icon="inline-start" />
      {leave.type}
    </Badge>
  );
}
