import type { RequestGroup, RequestStage, RequestType } from "@/types/integration";

export const REQUEST_TYPES: readonly RequestType[] = ["NEW_API", "CHANGE_API", "ACCESS", "SUPPORT"];

export const REQUEST_TYPE_LABELS: Record<RequestType, string> = {
  NEW_API: "New API",
  CHANGE_API: "Change to an API",
  ACCESS: "Access",
  SUPPORT: "Support or issue",
};

/** New and changed APIs go through triage, design and approvals, build, testing, acceptance and release. */
export const isApiRequestType = (type: RequestType) => type === "NEW_API" || type === "CHANGE_API";

/** Stages before any build or work starts, where the manager can still edit what was asked. Matches the backend. */
export const EDITABLE_STAGES: readonly RequestStage[] = ["TRIAGE", "DESIGN", "REVIEW", "INFO_NEEDED"];

export const REQUEST_STAGES: readonly RequestStage[] = [
  "TRIAGE",
  "DESIGN",
  "BUILD",
  "TEST",
  "UAT",
  "RELEASE",
  "REVIEW",
  "IN_WORK",
  "CONFIRM",
  "INFO_NEEDED",
  "CLOSED",
  "REJECTED",
];

export const REQUEST_STAGE_LABELS: Record<RequestStage, string> = {
  TRIAGE: "Triage",
  DESIGN: "Design",
  BUILD: "Build",
  TEST: "Test",
  UAT: "UAT",
  RELEASE: "Release",
  REVIEW: "Review",
  IN_WORK: "In work",
  CONFIRM: "Confirm",
  INFO_NEEDED: "Info needed",
  CLOSED: "Closed",
  REJECTED: "Rejected",
};

/** Stages behind each summary card; same groups as the backend's counts. */
export const REQUEST_GROUPS: Record<RequestGroup, { label: string; stages: RequestStage[]; accent: string }> = {
  waiting: {
    label: "Waiting for a decision",
    stages: ["TRIAGE", "REVIEW", "INFO_NEEDED"],
    accent: "bg-status-pending",
  },
  delivery: { label: "In delivery", stages: ["DESIGN", "BUILD", "TEST", "UAT", "RELEASE", "IN_WORK", "CONFIRM"], accent: "bg-primary" },
  done: { label: "Delivered", stages: ["CLOSED"], accent: "bg-status-success" },
  rejected: { label: "Rejected", stages: ["REJECTED"], accent: "bg-status-failed" },
};

const GROUP_STYLE: Record<RequestGroup, string> = {
  waiting: "bg-status-pending/15 text-orange-strong dark:bg-status-pending/20 dark:text-status-pending",
  delivery: "bg-primary-soft text-primary",
  done: "bg-status-success/10 text-status-success dark:bg-status-success/20",
  rejected: "bg-status-failed/10 text-status-failed dark:bg-status-failed/20",
};

/** Badge colours for a stage, by the group it belongs to. */
export function requestStageStyle(stage: RequestStage): string {
  const group = (Object.keys(REQUEST_GROUPS) as RequestGroup[]).find((g) => REQUEST_GROUPS[g].stages.includes(stage));
  return GROUP_STYLE[group ?? "waiting"];
}

export const SCORE_CRITERIA: { key: "businessValue" | "regulatory" | "users" | "deadline"; label: string }[] = [
  { key: "businessValue", label: "Business value" },
  { key: "regulatory", label: "Regulatory urgency" },
  { key: "users", label: "Users affected" },
  { key: "deadline", label: "Deadline closeness" },
];
