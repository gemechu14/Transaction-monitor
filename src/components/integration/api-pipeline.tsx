"use client";

import { Button } from "@/components/ui/button";
import { API_STAGES } from "@/config/api-stages";
import { ApiStageBadge } from "@/components/integration/api-stage-badge";
import { cn } from "@/lib/utils";
import type { CatalogApi } from "@/types/integration";

/** One column per stage, so it's easy to see what is moving through the lifecycle. */
export function ApiPipeline({
  apis,
  selectedId,
  onOpen,
}: {
  apis: CatalogApi[];
  selectedId: string | null;
  onOpen: (api: CatalogApi) => void;
}) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-2">
      {API_STAGES.map((stage) => {
        const inStage = apis.filter((api) => api.stage === stage);
        return (
          <section key={stage} aria-label={stage} className="w-64 shrink-0 rounded-2xl bg-muted/50 p-3">
            <div className="mb-3 flex items-center justify-between">
              <ApiStageBadge stage={stage} />
              <span className="text-sm font-semibold text-muted-foreground tabular-nums">{inStage.length}</span>
            </div>
            <div className="max-h-[60vh] space-y-2.5 overflow-y-auto">
              {inStage.map((api) => (
                <Button
                  key={api.id}
                  type="button"
                  variant="outline"
                  aria-pressed={api.id === selectedId}
                  onClick={() => onOpen(api)}
                  className={cn(
                    "h-auto w-full flex-col items-start gap-0.5 rounded-xl bg-card p-3.5 text-left font-normal whitespace-normal hover:border-primary/40 hover:bg-card hover:shadow-sm dark:bg-card dark:hover:bg-card",
                    api.id === selectedId && "border-primary ring-1 ring-primary",
                  )}
                >
                  <span className="text-sm font-semibold text-foreground">{api.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {api.version}, {api.company ?? "Internal"}
                  </span>
                  <span className="mt-2 text-[13px] text-foreground">{api.owner?.name ?? "No owner yet"}</span>
                </Button>
              ))}
              {!inStage.length && <p className="px-1 py-4 text-center text-xs text-muted-foreground">Nothing here</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}
