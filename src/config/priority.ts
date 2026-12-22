import type { TaskPriority } from "@/types/priority";

export const TASK_PRIORITIES: readonly TaskPriority[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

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
