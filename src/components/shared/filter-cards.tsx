"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface FilterCardItem<K extends string> {
  id: K;
  label: string;
  /** The main figure. Pass a formatted full value; cards never shorten numbers. */
  value: ReactNode;
  /** A smaller line under the figure, such as the amount. */
  sub?: ReactNode;
  /** Background class for the coloured bar on the left, e.g. `bg-status-failed`. */
  accentClassName?: string;
}

/**
 * Summary cards that double as a filter. Clicking a card selects it; clicking the
 * selected card again clears the filter (`onChange(null)`).
 */
export function FilterCards<K extends string>({
  items,
  active,
  onChange,
  label,
  isLoading,
  loadingCount = 4,
  className,
}: {
  items: FilterCardItem<K>[];
  active: K | null;
  onChange: (next: K | null) => void;
  /** Accessible name for the group, e.g. "Filter by status". */
  label: string;
  isLoading?: boolean;
  loadingCount?: number;
  className?: string;
}) {
  const count = isLoading ? loadingCount : items.length;

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2",
        count >= 4 ? "xl:grid-cols-4" : count === 3 ? "lg:grid-cols-3" : undefined,
        className,
      )}
    >
      {isLoading
        ? Array.from({ length: loadingCount }).map((_, index) => (
            <Card key={index} size="sm">
              <CardContent className="space-y-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-7 w-28" />
                <Skeleton className="h-4 w-32" />
              </CardContent>
            </Card>
          ))
        : items.map((item) => {
            const selected = item.id === active;
            return (
              <Button
                key={item.id}
                type="button"
                variant="outline"
                aria-pressed={selected}
                onClick={() => onChange(selected ? null : item.id)}
                className={cn(
                  "relative h-auto flex-col items-start justify-start gap-1 overflow-hidden rounded-xl bg-card px-4 py-3 text-left whitespace-normal hover:bg-card hover:shadow-sm dark:bg-card dark:hover:bg-card",
                  selected && "border-primary ring-1 ring-primary dark:border-primary",
                )}
              >
                {item.accentClassName && (
                  <span
                    aria-hidden
                    className={cn("absolute inset-y-0 left-0 w-1", item.accentClassName)}
                  />
                )}
                <span className="text-sm font-semibold text-foreground">{item.label}</span>
                <span className="text-2xl font-bold text-foreground tabular-nums">{item.value}</span>
                {item.sub && (
                  <span className="max-w-full truncate text-sm font-normal text-muted-foreground tabular-nums">
                    {item.sub}
                  </span>
                )}
              </Button>
            );
          })}
    </div>
  );
}
