import { Check } from "lucide-react";

import { REQUEST_STAGE_LABELS } from "@/config/request-stages";
import { cn } from "@/lib/utils";
import type { RequestStage } from "@/types/integration";

/**
 * The request's path as numbered steps. A request waiting on its requester
 * shows at the step it went back from; a rejected one stops where it was refused.
 */
export function RequestProgress({
  flow,
  stage,
  returnStage,
}: {
  flow: RequestStage[];
  stage: RequestStage;
  returnStage: RequestStage | null;
}) {
  const closed = stage === "CLOSED";
  const shown = stage === "INFO_NEEDED" ? (returnStage ?? flow[0]) : stage;
  const at = closed ? flow.length - 1 : Math.max(flow.indexOf(shown), 0);

  return (
    <div className="overflow-x-auto">
      <ol aria-label="Progress" className={cn("flex", flow.length > 5 && "min-w-[540px]")}>
        {flow.map((step, i) => {
          const done = i < at || closed;
          const current = i === at && !closed;
          return (
            <li key={step} aria-current={current ? "step" : undefined} className="flex-1 text-center">
              <span className="flex items-center">
                <span className={cn("h-0.5 flex-1", i === 0 ? "bg-transparent" : i <= at ? "bg-primary" : "bg-border")} />
                <span
                  className={cn(
                    "grid size-6 place-items-center rounded-full border-2 text-[11px] font-bold tabular-nums",
                    done && "border-primary bg-primary text-primary-foreground",
                    current && stage !== "REJECTED" && "border-primary bg-card text-primary",
                    current && stage === "REJECTED" && "border-status-failed bg-card text-status-failed",
                    !done && !current && "border-border bg-card text-muted-foreground",
                  )}
                >
                  {done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                </span>
                <span
                  className={cn(
                    "h-0.5 flex-1",
                    i === flow.length - 1 ? "bg-transparent" : i < at || closed ? "bg-primary" : "bg-border",
                  )}
                />
              </span>
              <span className={cn("mt-1 block text-[11px]", current ? "font-semibold text-foreground" : "text-muted-foreground")}>
                {REQUEST_STAGE_LABELS[step]}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
