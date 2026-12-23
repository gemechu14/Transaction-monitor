import type { Fit, TaskPriority, TaskStatus } from "@/types/tasks";

export const TASK_STATUSES: readonly TaskStatus[] = ["BACKLOG", "TODO", "IN_PROGRESS", "REVIEW", "BLOCKED", "DONE"];
export const TASK_PRIORITIES: readonly TaskPriority[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  BACKLOG: "Backlog",
  TODO: "To do",
  IN_PROGRESS: "In progress",
  REVIEW: "Review",
  BLOCKED: "Blocked",
  DONE: "Done",
};

export const STATUS_STYLES: Record<TaskStatus, string> = {
  BACKLOG: "bg-muted text-muted-foreground",
  TODO: "bg-muted text-foreground-2",
  IN_PROGRESS: "bg-primary-soft text-primary-strong",
  REVIEW: "bg-status-reversed/12 text-violet-700 dark:text-status-reversed",
  BLOCKED: "bg-status-failed/12 text-red-700 dark:text-status-failed",
  DONE: "bg-status-success/12 text-emerald-700 dark:text-status-success",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  CRITICAL: "Critical",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

export const PRIORITY_STYLES: Record<TaskPriority, string> = {
  CRITICAL: "bg-status-failed/12 text-red-700 dark:text-status-failed",
  HIGH: "bg-status-pending/15 text-amber-700 dark:text-status-pending",
  MEDIUM: "bg-primary-soft text-primary-strong",
  LOW: "bg-muted text-muted-foreground",
};

export const FIT_LABELS: Record<Fit, string> = {
  best: "Best fit",
  good: "Good fit",
  caution: "Possible",
  avoid: "Not now",
};

export const FIT_STYLES: Record<Fit, string> = {
  best: "bg-status-success/12 text-emerald-700 dark:text-status-success",
  good: "bg-primary-soft text-primary-strong",
  caution: "bg-status-pending/15 text-amber-700 dark:text-status-pending",
  avoid: "bg-muted text-muted-foreground",
};

/** How the board's columns are made. */
export type GroupBy = "bucket" | "status" | "person" | "priority";

export const GROUP_BY_LABELS: Record<GroupBy, string> = {
  bucket: "Bucket",
  status: "Progress",
  person: "Assigned to",
  priority: "Priority",
};
