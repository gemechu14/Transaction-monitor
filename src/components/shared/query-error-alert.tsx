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

/**
 * A failed data request: what didn't load, why in plain words, what to do, and a
 * button to try again. `page` fills an otherwise empty page; the default sits above
 * the parts that did load.
 */
export function QueryErrorAlert({
  title,
  error,
  onRetry,
  isRetrying,
  page = false,
  className,
}: {
  /** What didn't load, e.g. "Channel figures couldn't load". */
  title: string;
  error: unknown;
  onRetry?: () => void;
  isRetrying?: boolean;
  /** Nothing else on the page loaded: show it large and centred. */
  page?: boolean;
  className?: string;
}) {
  const why = explainError(error);
  const Icon = ICONS[why.kind];
  const retry = onRetry && (
    <Button variant={page ? "default" : "outline"} size={page ? "default" : "sm"} onClick={onRetry} disabled={isRetrying}>
      <RefreshCw data-icon="inline-start" className={cn(isRetrying && "animate-spin")} />
      {isRetrying ? "Trying again…" : "Try again"}
    </Button>
  );

  if (page) {
    return (
      <div
        role="alert"
        className={cn(
          "flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center",
          "bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--color-destructive)_7%,transparent),transparent_65%)]",
          className,
        )}
      >
        <div className="relative mb-5">
          <span aria-hidden className="absolute inset-0 -m-3 rounded-full bg-destructive/5" />
          <span className="relative flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive ring-8 ring-destructive/5">
            <Icon className="size-6" />
          </span>
        </div>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{why.message}</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{why.hint}</p>
        {retry && <div className="mt-6">{retry}</div>}
        {why.status !== null && <p className="mt-4 text-xs text-muted-foreground/70">Error {why.status}</p>}
      </div>
    );
  }

  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-destructive/20 bg-destructive/[0.03] p-4 sm:flex-row sm:items-center",
        className,
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">
          {why.message} {why.hint}
          {why.status !== null && <span className="text-muted-foreground/70"> (error {why.status})</span>}
        </p>
      </div>
      {retry}
    </div>
  );
}
