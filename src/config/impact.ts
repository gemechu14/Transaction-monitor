import type { MilestoneKind } from "@/types/impact";

export const MILESTONE_KINDS: readonly MilestoneKind[] = ["API", "APP", "PLATFORM", "TEAM", "RELIABILITY"];

export const MILESTONE_LABELS: Record<MilestoneKind, string> = {
  API: "API",
  APP: "App",
  PLATFORM: "Platform",
  TEAM: "Team",
  RELIABILITY: "Reliability",
};

export const MILESTONE_STYLES: Record<MilestoneKind, string> = {
  API: "bg-primary-soft text-primary-strong",
  APP: "bg-status-reversed/12 text-violet-700 dark:text-status-reversed",
  PLATFORM: "bg-muted text-foreground-2",
  TEAM: "bg-status-pending/15 text-amber-700 dark:text-status-pending",
  RELIABILITY: "bg-status-success/12 text-emerald-700 dark:text-status-success",
};

/** Range presets: the last N full days, up to yesterday. */
export const IMPACT_RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "12 months" },
] as const;
