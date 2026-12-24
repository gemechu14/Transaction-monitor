import type { ApiEnvironment, ApiSecurityStage, ApiStage } from "@/types/integration";

/** In lifecycle order. */
export const API_STAGES: readonly ApiStage[] = ["Requested", "Design", "Development", "Testing", "UAT", "Production", "Deprecated", "Retired"];

export const API_ENVIRONMENTS: readonly ApiEnvironment[] = ["Test", "UAT", "Production"];

/** In order: the security work done with an outside company before it can connect. */
export const API_SECURITY_STAGES: readonly ApiSecurityStage[] = ["NOT_NEEDED", "NOT_STARTED", "MEETING", "VPN_FORM_SENT", "COMPLETED"];

export const API_SECURITY_LABELS: Record<ApiSecurityStage, string> = {
  NOT_NEEDED: "Not needed",
  NOT_STARTED: "Not started",
  MEETING: "Meeting",
  VPN_FORM_SENT: "VPN form sent",
  COMPLETED: "Completed",
};

/** Security stages where the work waits on the security team (VPN, meetings). */
export const SECURITY_HOLD_STAGES: readonly ApiSecurityStage[] = ["NOT_STARTED", "MEETING", "VPN_FORM_SENT"];

/** The API furthest from done whose security work holds an open request up, or null. */
export function securityHold<T extends { securityStage: ApiSecurityStage }>(request: { stage: string; apis: T[] }): T | null {
  if (request.stage === "CLOSED" || request.stage === "REJECTED") return null;
  const held = request.apis.filter((a) => SECURITY_HOLD_STAGES.includes(a.securityStage));
  held.sort((a, b) => API_SECURITY_STAGES.indexOf(a.securityStage) - API_SECURITY_STAGES.indexOf(b.securityStage));
  return held[0] ?? null;
}

export const API_SECURITY_STYLES: Record<ApiSecurityStage, string> = {
  NOT_NEEDED: "bg-muted text-muted-foreground",
  NOT_STARTED: "bg-muted text-foreground-2",
  MEETING: "bg-status-reversed/10 text-status-reversed dark:bg-status-reversed/20",
  VPN_FORM_SENT: "bg-status-pending/15 text-orange-strong dark:bg-status-pending/20 dark:text-status-pending",
  COMPLETED: "bg-status-success/10 text-status-success dark:bg-status-success/20",
};

/** Badge colours per stage; the dot uses the text colour. */
export const API_STAGE_STYLES: Record<ApiStage, string> = {
  Requested: "bg-muted text-muted-foreground",
  Design: "bg-status-reversed/10 text-status-reversed dark:bg-status-reversed/20",
  Development: "bg-primary-soft text-primary",
  Testing: "bg-status-pending/15 text-orange-strong dark:bg-status-pending/20 dark:text-status-pending",
  UAT: "bg-status-reversed/10 text-status-reversed dark:bg-status-reversed/20",
  Production: "bg-status-success/10 text-status-success dark:bg-status-success/20",
  Deprecated: "bg-muted text-muted-foreground line-through decoration-muted-foreground/50",
  Retired: "bg-muted text-muted-foreground",
};

/** Live APIs (and retired ones, kept for their history): a member's edits and deletes wait for the manager; during development they apply at once. */
export const isLiveApi = (stage: ApiStage) => stage === "Production" || stage === "Deprecated" || stage === "Retired";

/** How soon a register date ends up "due": contracts and reviews show a warning this many days ahead. */
export const DUE_SOON_DAYS = 60;

/** "Overdue by 12 days" or "In 40 days" for a register date close to today, else null. */
export function dueLabel(date: string | null, today: string): { label: string; overdue: boolean } | null {
  if (!date) return null;
  const days = Math.round((Date.parse(date.slice(0, 10)) - Date.parse(today)) / 86_400_000);
  if (days < 0) return { label: `Overdue by ${-days} ${-days === 1 ? "day" : "days"}`, overdue: true };
  if (days === 0) return { label: "Today", overdue: true };
  if (days <= DUE_SOON_DAYS) return { label: `In ${days} ${days === 1 ? "day" : "days"}`, overdue: false };
  return null;
}
