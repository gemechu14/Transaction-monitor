"use client";

import type { ReactNode } from "react";

import { ApiStageBadge } from "@/components/integration/api-stage-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ImpactResponse } from "@/types/impact";

/** One headline number with what it means underneath. */
export function StatTile({
  label,
  value,
  hint,
  icon,
  isLoading,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  isLoading?: boolean;
  tone?: "default" | "good" | "bad";
}) {
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
          {icon && <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>}
          {label}
        </p>
        {isLoading ? (
          <>
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-4 w-32" />
          </>
        ) : (
          <>
            <p
              className={cn(
                "text-2xl font-bold tabular-nums",
                tone === "good" && "text-primary",
                tone === "bad" && "text-red-700 dark:text-status-failed",
              )}
            >
              {value}
            </p>
            {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** "99.95%": two decimals, since the difference between 99.9 and 99.99 matters. */
export function formatUptime(fraction: number): string {
  return `${(Math.floor(fraction * 10_000) / 100).toFixed(2)}%`;
}

/** How many APIs sit in each stage, as one-colour bars with the count beside each. */
export function ApiStagesCard({ apis, isLoading }: { apis?: ImpactResponse["apis"]; isLoading: boolean }) {
  const max = Math.max(1, ...(apis?.stages.map((s) => s.count) ?? [0]));
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">APIs by stage</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading || !apis ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : (
          <ul className="space-y-2.5">
            {apis.stages.map((s) => (
              <li key={s.stage} className="grid grid-cols-[7.5rem_minmax(0,1fr)_2.5rem] items-center gap-3">
                <span>
                  <ApiStageBadge stage={s.stage} />
                </span>
                <span className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${(s.count / max) * 100}%`, minWidth: s.count ? 4 : 0 }}
                  />
                </span>
                <span className="text-right text-sm font-semibold text-foreground tabular-nums">{formatNumber(s.count)}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
