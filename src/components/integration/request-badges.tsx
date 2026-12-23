import { AlertTriangle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { REQUEST_STAGE_LABELS, requestStageStyle } from "@/config/request-stages";
import { cn } from "@/lib/utils";
import type { IntegrationRequest, RequestStage } from "@/types/integration";

export function RequestStageBadge({ stage }: { stage: RequestStage }) {
  return (
    <Badge variant="secondary" className={cn("gap-1.5", requestStageStyle(stage))}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {REQUEST_STAGE_LABELS[stage]}
    </Badge>
  );
}

export function OverdueBadge() {
  return (
    <Badge variant="destructive" className="border border-status-failed/30">
      <AlertTriangle data-icon="inline-start" />
      Overdue
    </Badge>
  );
}

/** The 1–5 priority score as a bar and a number. */
export function ScoreBar({ score, className }: { score: number | null; className?: string }) {
  if (score === null) return <span className="text-sm text-muted-foreground">Not scored</span>;
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)} title="Weighted score, 1 to 5">
      <span className="relative h-2 w-20 overflow-hidden rounded-full bg-primary/15">
        <span
          className="absolute inset-y-0 left-0 rounded-full bg-primary"
          style={{ width: `${(score / 5) * 100}%` }}
        />
      </span>
      <span className="text-sm font-semibold text-foreground tabular-nums">{score.toFixed(2)}</span>
    </span>
  );
}

/** The asking team or company, marked internal or external, with who logged it. */
export function RequestFrom({ request }: { request: Pick<IntegrationRequest, "requesterKind" | "requesterOrg" | "requester"> }) {
  const external = request.requesterKind === "EXTERNAL";
  return (
    <span className="flex min-w-36 flex-col items-start gap-1">
      <span className="flex flex-wrap items-center gap-1.5">
        <span className="font-medium text-foreground">{request.requesterOrg ?? request.requester.name}</span>
        <Badge variant={external ? "info" : "outline"}>{external ? "External" : "Internal"}</Badge>
      </span>
      {request.requesterOrg && <span className="text-xs text-muted-foreground">Logged by {request.requester.name}</span>}
    </span>
  );
}
