"use client";

import { ArrowLeftRight, Banknote, CheckCircle2, Clock, PiggyBank, TriangleAlert } from "lucide-react";

import { StatTile } from "@/components/impact/impact-stats";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateLabel } from "@/lib/date";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ImpactValue, TargetProgress } from "@/types/impact";

/** One monthly target: a bar filled to the share reached, with a tick where the team should be by today. */
function TargetBar({ label, progress, format }: { label: string; progress: TargetProgress; format: (n: number) => string }) {
  const pct = (n: number) => `${Math.min(100, (n / (progress.target || 1)) * 100)}%`;
  const Icon = progress.onTrack ? CheckCircle2 : TriangleAlert;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <span
          className={cn(
            "inline-flex items-center gap-1 text-xs font-medium",
            progress.onTrack ? "text-emerald-700 dark:text-status-success" : "text-amber-700 dark:text-status-pending",
          )}
        >
          <Icon className="size-3.5" aria-hidden />
          {progress.onTrack ? "On track" : "Behind"}
        </span>
      </div>
      <div className="relative h-2.5 rounded-full bg-muted" aria-hidden>
        <span className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: pct(progress.actual) }} />
        <span className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground/60" style={{ left: pct(progress.expectedByNow) }} />
      </div>
      <p className="text-sm text-muted-foreground tabular-nums">
        {format(progress.actual)} of {format(progress.target)} ({formatPercent(progress.share, 1)}). By today:{" "}
        {format(progress.expectedByNow)}.
      </p>
    </div>
  );
}

const missing = (sources: string[]) =>
  sources.length ? `Leaves out ${sources.join(", ")}, which WSO2 didn't answer for.` : null;

/** Transactions, value and effort saved over the period, and the month against the targets in Settings. */
export function ValueSection({ value, isLoading }: { value?: ImpactValue | null; isLoading: boolean }) {
  if (!isLoading && !value) {
    return (
      <Alert>
        <TriangleAlert />
        <AlertDescription>
          Transaction figures, effort saved and monthly targets need WSO2, which couldn&apos;t be reached. The rest of the page is
          up to date.
        </AlertDescription>
      </Alert>
    );
  }
  const range = value?.range;
  const month = value?.month;
  const loading = isLoading || !value;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Transactions"
          icon={<ArrowLeftRight />}
          isLoading={loading}
          value={range ? formatNumber(range.transactions) : "–"}
          hint={range ? (missing(range.missingSources) ?? "Across every channel, from WSO2") : "Not available"}
        />
        <StatTile
          label="Value moved"
          icon={<Banknote />}
          isLoading={loading}
          value={range ? formatCurrency(range.amount) : "–"}
        />
        <StatTile
          label="Hours saved"
          icon={<Clock />}
          isLoading={loading}
          value={range ? formatNumber(range.saved.hours) : "–"}
          hint={
            value &&
            `${value.effort.minutesPerTransaction} min a transaction, ${value.effort.automatedShare}% automated`
          }
        />
        <StatTile
          label="Cost saved"
          icon={<PiggyBank />}
          isLoading={loading}
          value={range ? formatCurrency(range.saved.cost) : "–"}
          hint={value && `At ${formatCurrency(value.effort.hourlyCost)} an hour`}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">
            Monthly targets{month && <>, {formatDateLabel(month.from)} to {formatDateLabel(month.to)}</>}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {month ? (
            <>
              <TargetBar label="Volume" progress={month.volume} format={(n) => `${formatNumber(n)} transactions`} />
              <TargetBar label="Value" progress={month.value} format={formatCurrency} />
              {missing(month.missingSources) && <p className="text-xs text-muted-foreground">{missing(month.missingSources)}</p>}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{loading ? "Loading…" : "WSO2 didn't answer for this month."}</p>
          )}
          {value && (
            <p className="text-sm text-muted-foreground">
              Success rate target: {value.successRateTarget}%. Not measured yet, because WSO2 doesn&apos;t report success rates.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
