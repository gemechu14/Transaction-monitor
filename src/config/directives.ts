import type { DirectiveState } from "@/types/directives";

export const DIRECTIVE_STATES: readonly DirectiveState[] = ["SENT", "IN_PROGRESS", "REPORTED", "DONE", "CANCELLED"];

export const DIRECTIVE_STATE_LABELS: Record<DirectiveState, string> = {
  SENT: "Waiting for the manager",
  IN_PROGRESS: "In progress",
  REPORTED: "Waiting for confirmation",
  DONE: "Done",
  CANCELLED: "Cancelled",
};

export const DIRECTIVE_STATE_STYLES: Record<DirectiveState, string> = {
  SENT: "bg-status-pending/15 text-amber-700 dark:text-status-pending",
  IN_PROGRESS: "bg-primary-soft text-primary-strong",
  REPORTED: "bg-status-reversed/12 text-violet-700 dark:text-status-reversed",
  DONE: "bg-status-success/12 text-emerald-700 dark:text-status-success",
  CANCELLED: "bg-muted text-muted-foreground",
};

/** Bar colour on the state cards. */
export const DIRECTIVE_STATE_ACCENTS: Record<DirectiveState, string> = {
  SENT: "bg-status-pending",
  IN_PROGRESS: "bg-primary",
  REPORTED: "bg-status-reversed",
  DONE: "bg-status-success",
  CANCELLED: "bg-muted-foreground",
};
