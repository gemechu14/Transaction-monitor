import type { ApiEnvironment, ApiStage } from "@/types/integration";

/** In lifecycle order. */
export const API_STAGES: readonly ApiStage[] = ["Requested", "Design", "Development", "Testing", "UAT", "Production", "Deprecated"];

export const API_ENVIRONMENTS: readonly ApiEnvironment[] = ["Test", "UAT", "Production"];

/** Badge colours per stage; the dot uses the text colour. */
export const API_STAGE_STYLES: Record<ApiStage, string> = {
  Requested: "bg-muted text-muted-foreground",
  Design: "bg-status-reversed/10 text-status-reversed dark:bg-status-reversed/20",
  Development: "bg-primary-soft text-primary",
  Testing: "bg-status-pending/15 text-orange-strong dark:bg-status-pending/20 dark:text-status-pending",
  UAT: "bg-status-reversed/10 text-status-reversed dark:bg-status-reversed/20",
  Production: "bg-status-success/10 text-status-success dark:bg-status-success/20",
  Deprecated: "bg-muted text-muted-foreground line-through decoration-muted-foreground/50",
};
