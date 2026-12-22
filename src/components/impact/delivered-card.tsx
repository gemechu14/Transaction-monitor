"use client";

import Link from "next/link";
import { PackageCheck } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { addisDay, formatDateLabel } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import type { ImpactResponse } from "@/types/impact";

/** Requests closed in the range, newest first, each linking to the request. */
export function DeliveredCard({ delivery, isLoading }: { delivery?: ImpactResponse["delivery"]; isLoading: boolean }) {
  const items = [...(delivery?.delivered ?? [])].sort((a, b) => b.closedAt.localeCompare(a.closedAt));
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Delivered in this period</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading || !delivery ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <>
            <dl className="grid grid-cols-3 gap-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Requests</dt>
                <dd className="text-lg font-bold tabular-nums">{formatNumber(delivery.requestsDelivered)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Tasks done</dt>
                <dd className="text-lg font-bold tabular-nums">{formatNumber(delivery.tasksCompleted)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">In delivery now</dt>
                <dd className="text-lg font-bold tabular-nums">{formatNumber(delivery.inDeliveryNow)}</dd>
              </div>
            </dl>
            {items.length ? (
              <ul className="max-h-80 divide-y divide-border overflow-y-auto rounded-xl border border-border">
                {items.map((r) => (
                  <li key={r.id}>
                    <Link href={`/requests?open=${r.id}`} className="flex items-start justify-between gap-3 px-3 py-2.5 text-sm hover:bg-muted/60">
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-foreground">{r.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {r.id}
                          {r.owner && `, ${r.owner}`}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">{formatDateLabel(addisDay(r.closedAt))}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <PackageCheck className="size-4" />
                No requests closed in this period.
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
