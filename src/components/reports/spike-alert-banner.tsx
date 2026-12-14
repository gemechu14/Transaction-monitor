import { CircleCheck, TriangleAlert } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function SpikeAlertBanner({
  title,
  description,
  isLoading,
  calm = false,
}: {
  title?: string;
  description: string;
  isLoading?: boolean;
  /** Nothing unusual found: green "all clear" look instead of the red alert. */
  calm?: boolean;
}) {
  const Icon = calm ? CircleCheck : TriangleAlert;
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border border-l-4 bg-card px-4 py-4 ring-1 ring-foreground/10 sm:px-6",
        calm
          ? "border-status-success/30 border-l-status-success"
          : "border-status-failed/30 border-l-status-failed",
      )}
    >
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          calm ? "bg-status-success/10 text-status-success" : "bg-status-failed/10 text-status-failed",
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 space-y-1">
        <p
          className={cn(
            "text-[10px] font-semibold tracking-wider uppercase",
            calm ? "text-status-success" : "text-status-failed",
          )}
        >
          {calm ? "Spike check · All clear" : "Spike alert · Active review"}
        </p>
        {isLoading || !title ? (
          <Skeleton className="h-5 w-64" />
        ) : (
          <h2 className="text-base font-semibold text-foreground sm:text-lg">{title}</h2>
        )}
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
