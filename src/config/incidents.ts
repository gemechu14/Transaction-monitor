import type { IncidentSeverity, IncidentSource, IncidentState } from "@/types/incidents";

export const SEVERITIES: readonly IncidentSeverity[] = ["SEV1", "SEV2", "SEV3", "SEV4"];

export const SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  SEV1: "SEV1, outage",
  SEV2: "SEV2, major",
  SEV3: "SEV3, minor",
  SEV4: "SEV4, low",
};

/** What each severity means, shown when reporting. SEV1 and SEV2 count as downtime. */
export const SEVERITY_HINTS: Record<IncidentSeverity, string> = {
  SEV1: "A service is down for customers or a partner. Counts as downtime.",
  SEV2: "A service works badly for many users. Counts as downtime.",
  SEV3: "Some users or one partner see errors; there is a workaround.",
  SEV4: "Cosmetic or internal; no customer impact.",
};

export const SEVERITY_STYLES: Record<IncidentSeverity, string> = {
  SEV1: "bg-status-failed text-white",
  SEV2: "bg-status-failed/12 text-red-700 dark:text-status-failed",
  SEV3: "bg-status-pending/15 text-amber-700 dark:text-status-pending",
  SEV4: "bg-muted text-muted-foreground",
};

export const INCIDENT_STATES: readonly IncidentState[] = ["OPEN", "ACKNOWLEDGED", "FIXING", "VERIFYING", "ROOT_CAUSE", "CLOSED"];

export const INCIDENT_STATE_LABELS: Record<IncidentState, string> = {
  OPEN: "Open",
  ACKNOWLEDGED: "Acknowledged",
  FIXING: "Fixing",
  VERIFYING: "Verifying the fix",
  ROOT_CAUSE: "Root cause to record",
  CLOSED: "Closed",
};

export const INCIDENT_STATE_STYLES: Record<IncidentState, string> = {
  OPEN: "bg-status-failed/12 text-red-700 dark:text-status-failed",
  ACKNOWLEDGED: "bg-status-pending/15 text-amber-700 dark:text-status-pending",
  FIXING: "bg-status-pending/15 text-amber-700 dark:text-status-pending",
  VERIFYING: "bg-primary-soft text-primary-strong",
  ROOT_CAUSE: "bg-status-reversed/12 text-violet-700 dark:text-status-reversed",
  CLOSED: "bg-status-success/12 text-emerald-700 dark:text-status-success",
};

export const SOURCE_LABELS: Record<IncidentSource, string> = {
  REPORTED: "Reported",
  THRESHOLD_ALERT: "Threshold alert",
};

/** "45 min", "3 h 20 min", "2 d 4 h". */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${Math.max(0, minutes)} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`;
  const days = Math.floor(hours / 24);
  return hours % 24 ? `${days} d ${hours % 24} h` : `${days} d`;
}
