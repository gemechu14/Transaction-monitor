"use client";

import { Clock, CloudOff, Lock, RefreshCw, SearchX, ServerCrash, TriangleAlert, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { explainError, type ErrorKind } from "@/lib/api/error-message";
import { cn } from "@/lib/utils";

const ICONS: Record<ErrorKind, LucideIcon> = {
  offline: CloudOff,
  access: Lock,
  missing: SearchX,
  slow: Clock,
  busy: Clock,
  server: ServerCrash,
  request: TriangleAlert,
  unknown: TriangleAlert,
};

/** A failed data request, the same on every page: an icon, what didn't load, why in a few words, and Try again. */
export function QueryErrorAlert({
  title,
  error,
  onRetry,
  isRetrying,
  className,
}: {
  /** What didn't load, e.g. "Channel figures couldn't load". */
  title: string;
  error: unknown;
  onRetry?: () => void;
  isRetrying?: boolean;
  className?: string;
}) {
  const why = explainError(error);
  const Icon = ICONS[why.kind];
  return (
    <div
      role="alert"
      className={cn("flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-10 text-center", className)}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive ring-8 ring-destructive/5">
        <Icon className="size-5" />
      </span>
      <h2 className="mt-4 text-sm font-semibold text-foreground">{why.title ?? title}</h2>
      <p className="mt-1 max-w-sm text-sm text-pretty text-muted-foreground">{why.message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-5" onClick={onRetry} disabled={isRetrying}>
          <RefreshCw data-icon="inline-start" className={cn(isRetrying && "animate-spin")} />
          Try again
        </Button>
      )}
    </div>
  );
}
