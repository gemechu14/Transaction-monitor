"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/api/error-message";
import { cn } from "@/lib/utils";

/** A failed data request: what didn't load, why, and a button to try again. */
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
  return (
    <Alert variant="destructive" className={cn(onRetry && "pr-32", className)}>
      <AlertTriangle />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{describeError(error)}</AlertDescription>
      {onRetry && (
        <AlertAction>
          <Button variant="outline" size="sm" onClick={onRetry} disabled={isRetrying}>
            <RefreshCw className={cn(isRetrying && "animate-spin")} />
            Try again
          </Button>
        </AlertAction>
      )}
    </Alert>
  );
}
