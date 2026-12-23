"use client";

import { Sparkline } from "@/components/charts/sparkline";
import { AppKindBadge, AppKindTile } from "@/components/integration/app-kind-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { ConsumerApp } from "@/lib/consumer-apps";
import { cn } from "@/lib/utils";

/** One consumer app: who it is, its 30-day amount and count, and a daily sparkline. Opens the app's panel. */
export function ConsumerAppCard({
  app,
  selected,
  onOpen,
}: {
  app: ConsumerApp;
  selected: boolean;
  onOpen: () => void;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={selected}
      onClick={onOpen}
      className={cn(
        "h-auto flex-col items-stretch justify-between gap-5 rounded-2xl bg-card p-5 text-left font-normal whitespace-normal hover:border-primary/40 hover:bg-card hover:shadow-md dark:bg-card dark:hover:bg-card",
        selected && "border-primary ring-1 ring-primary dark:border-primary",
      )}
    >
      <span className="flex items-start gap-3">
        <AppKindTile kind={app.kind} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-semibold text-foreground">{app.name}</span>
          <span className="block truncate text-[13px] text-muted-foreground">
            {app.businessOwner ?? app.description}
          </span>
        </span>
        <AppKindBadge kind={app.kind} />
      </span>

      <span className="flex items-end justify-between gap-4">
        {app.loaded ? (
          <span className="min-w-0">
            <span className="block truncate text-xl font-bold text-foreground tabular-nums">
              {formatCurrency(app.amount)}
            </span>
            <span className="block text-xs text-muted-foreground tabular-nums">
              {app.count > 0 ? `${formatNumber(app.count)} transactions` : "No transactions in this period"}
            </span>
          </span>
        ) : (
          <span className="space-y-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-3 w-28" />
          </span>
        )}
        <span className="w-28 shrink-0">
          {app.loaded && app.count > 0 && <Sparkline data={app.daily} color="var(--primary)" height={36} />}
        </span>
      </span>
    </Button>
  );
}

export function ConsumerAppCardSkeleton() {
  return (
    <Card className="rounded-2xl">
      <CardContent className="space-y-5">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <Skeleton className="h-6 w-44" />
      </CardContent>
    </Card>
  );
}
