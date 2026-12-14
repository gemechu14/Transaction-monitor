"use client";

import { useMemo, useState } from "react";
import { Activity, Download, FileText, ShieldCheck, TrendingUp } from "lucide-react";

import { DateRangePicker } from "@/components/overview/date-range-picker";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SampleDataBadge } from "@/components/ui/sample-data-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ByPlatformTableCard } from "@/components/reports/by-platform-table-card";
import { ChannelMixCard, type ChannelMixRow } from "@/components/reports/channel-mix-card";
import {
  ChannelMovementsTableCard,
  type MovementRow,
} from "@/components/reports/channel-movements-table-card";
import { ExecutiveBriefCard } from "@/components/reports/executive-brief-card";
import { ExecutiveReadCard } from "@/components/reports/executive-read-card";
import { ImpactNotesRow, type ImpactNote } from "@/components/reports/impact-notes-row";
import { buildDayByDayReport } from "@/components/reports/report-builders";
import {
  buildSourcePulseReport,
  buildUnusualDaysReport,
} from "@/components/reports/report-template-builders";
import {
  ReportTemplatesTab,
  TEMPLATE_ICONS,
  type ReportTemplate,
} from "@/components/reports/report-templates-tab";
import { ReportStatTile } from "@/components/reports/report-stat-tile";
import { ResponseBriefCard } from "@/components/reports/response-brief-card";
import { SpikeAlertBanner } from "@/components/reports/spike-alert-banner";
import { SpikeDaysTableCard } from "@/components/reports/spike-days-table-card";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { CHANNELS } from "@/config/channels";
import { WSO2_SOURCE_LABELS, WSO2_SOURCES, type Wso2Source } from "@/config/wso2-sources";
import {
  eachDay,
  formatDateLabel,
  formatDateRangeLabel,
  getLastNDays,
  shiftRangeBack,
  toISODate,
  type DateRange,
} from "@/lib/date";
import {
  formatAmountValue,
  formatNumber,
  formatCurrency,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";
import { useAllAdvanced, useChannelSummary, useDailyTransaction, useKpis } from "@/hooks";
import { groupDays, liveDayRows } from "@/lib/channels";
import { dailySeries, pickSourceTotals } from "@/lib/overview";
import { buildLiveSourceRows, fractionChange, type LiveSourceRow } from "@/lib/reports-live";
import { detectSpikes, MIN_DAYS_FOR_SPIKES } from "@/lib/spikes";
import type { ChannelSummary, Kpi } from "@/types/api";

type ReportTab = "pulse" | "impact" | "spikes" | "templates";

const SOURCE_ITEMS: Record<string, string> = Object.fromEntries(
  WSO2_SOURCES.map((id) => [id, WSO2_SOURCE_LABELS[id]]),
);

/** Helper line for tiles that still show sample figures. */
const SAMPLE_NOTE = "Sample data";

function findKpi(kpis: Kpi[], id: string): Kpi | undefined {
  return kpis.find((k) => k.id === id);
}

function failureRate(summary: ChannelSummary): number {
  return summary.transactionCount
    ? (summary.failedCount + summary.reversedCount) / summary.transactionCount
    : 0;
}

function downloadPlatformCsv(rows: LiveSourceRow[]) {
  const header = ["Source", "Transactions", "Amount", "Count change %", "Amount change %"];
  const percent = (value: number | null) => (value === null ? "" : (value * 100).toFixed(2));
  const lines = rows.map((row) =>
    [
      `"${row.name}"`,
      row.transactionCount,
      row.totalValue.toFixed(2),
      percent(row.change),
      percent(row.amountChange),
    ].join(","),
  );
  const csv = [header.join(","), ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "source-pulse.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const [range, setRange] = useState<DateRange>(() => getLastNDays(30));
  const [source, setSource] = useState<Wso2Source>("all");
  const [tab, setTab] = useState<ReportTab>("pulse");

  const previousRange = useMemo(() => shiftRangeBack(range), [range]);

  // Real WSO2 counts and amounts, for this period and the one before it.
  const liveQuery = useAllAdvanced({ startDate: range.from, endDate: range.to });
  const previousLiveQuery = useAllAdvanced({
    startDate: previousRange.from,
    endDate: previousRange.to,
  });
  const liveError = liveQuery.error ?? previousLiveQuery.error;
  const isLiveLoading = liveQuery.isPending || previousLiveQuery.isPending;
  const liveTotals = pickSourceTotals(liveQuery.data, source);
  const previousLiveTotals = pickSourceTotals(previousLiveQuery.data, source);
  const liveAmountChange = liveTotals
    ? fractionChange(liveTotals.totalAmount, previousLiveTotals?.totalAmount)
    : null;
  const liveCountChange = liveTotals
    ? fractionChange(liveTotals.totalTransactions, previousLiveTotals?.totalTransactions)
    : null;
  const platformRows = buildLiveSourceRows(liveQuery.data, previousLiveQuery.data, source);
  const sourceLabel = WSO2_SOURCE_LABELS[source];

  // Unusual days: real daily counts for the source, full days only (today is still filling up).
  const dailyQuery = useDailyTransaction({ startDate: range.from, endDate: range.to, source });
  const fullDays = useMemo(() => {
    const today = toISODate(new Date());
    return dailySeries(dailyQuery.data, range).filter((day) => day.date < today);
  }, [dailyQuery.data, range]);
  const spikes = useMemo(() => detectSpikes(fullDays), [fullDays]);
  const biggestSpike = [...spikes.days].sort(
    (a, b) => Math.abs(b.deviation) - Math.abs(a.deviation),
  )[0];
  const spikeTitle = !spikes.enoughData
    ? `Pick at least ${MIN_DAYS_FOR_SPIKES} full days to check ${sourceLabel} for unusual days`
    : biggestSpike
      ? `${spikes.days.length} unusual ${spikes.days.length === 1 ? "day" : "days"} for ${sourceLabel}, biggest on ${formatDateLabel(
          biggestSpike.date,
        )} (${formatSignedPercent(biggestSpike.deviation)} vs a typical day)`
      : `No unusual days for ${sourceLabel}`;

  // Sample figures (success, latency, flows, movements): all sample platforms.
  const kpisQuery = useKpis({ ...range });
  const channelSummaryQuery = useChannelSummary({ ...range });
  const previousSummaryQuery = useChannelSummary({ ...previousRange });

  const kpis = kpisQuery.data ?? [];
  const channelSummary = channelSummaryQuery.data ?? [];
  const previousSummary = previousSummaryQuery.data ?? [];
  const isLoading =
    kpisQuery.isLoading || channelSummaryQuery.isLoading || previousSummaryQuery.isLoading;

  const daysSelected = eachDay(range.from, range.to).length;

  const successRateKpi = findKpi(kpis, "success-rate");
  const avgValueKpi = findKpi(kpis, "avg-value");

  const totalCount = channelSummary.reduce((acc, s) => acc + s.transactionCount, 0);
  const totalFailed = channelSummary.reduce((acc, s) => acc + s.failedCount, 0);
  const totalPending = channelSummary.reduce((acc, s) => acc + s.pendingCount, 0);
  const totalReversed = channelSummary.reduce((acc, s) => acc + s.reversedCount, 0);
  const successCount = Math.max(0, totalCount - totalFailed - totalPending - totalReversed);
  const meanLatency = totalCount
    ? channelSummary.reduce((acc, s) => acc + (s.avgLatencyMs ?? 0) * s.transactionCount, 0) /
      totalCount
    : 0;
  const totalValueSum = channelSummary.reduce((acc, s) => acc + s.totalValue, 0);

  const previousByChannel = new Map(previousSummary.map((s) => [s.channel, s]));

  const movementRows: MovementRow[] = channelSummary
    .map((s) => {
      const prev = previousByChannel.get(s.channel);
      const observed = failureRate(s);
      const baseline = prev ? failureRate(prev) : observed;
      const movementPts = (observed - baseline) * 100;
      return {
        channel: s.channel,
        baseline,
        observed,
        movementPts,
        status: (movementPts >= 0.05 ? "investigate" : "normal") as MovementRow["status"],
      };
    })
    .sort((a, b) => b.movementPts - a.movementPts);

  const topPlatform = platformRows[0];
  const narrative = topPlatform
    ? `${topPlatform.name} led traffic with ${formatNumber(
        topPlatform.transactionCount,
      )} transactions and ${formatCurrency(topPlatform.totalValue)} processed.`
    : "";

  const growthChannel = platformRows
    .filter((r): r is LiveSourceRow & { change: number } => r.change !== null && r.change > 0)
    .sort((a, b) => b.change - a.change)[0];
  const growthLabel = growthChannel
    ? `${growthChannel.name} changed ${formatSignedPercent(
        growthChannel.change,
      )} against the prior period.`
    : null;

  const topMovement = movementRows[0];
  const flagLabel =
    topMovement && topMovement.movementPts > 0
      ? `${CHANNELS[topMovement.channel]?.name ?? topMovement.channel} failure rate increased by ${topMovement.movementPts.toFixed(2)} points.`
      : null;

  const incomingValueTotal = channelSummary.reduce((acc, s) => acc + s.incomingValue, 0);
  const outgoingValueTotal = channelSummary.reduce((acc, s) => acc + s.outgoingValue, 0);
  const incomingCountTotal = channelSummary.reduce((acc, s) => acc + s.incomingCount, 0);
  const outgoingCountTotal = channelSummary.reduce((acc, s) => acc + s.outgoingCount, 0);
  const netSettlement = incomingValueTotal - outgoingValueTotal;

  const channelMixRows: ChannelMixRow[] = [...channelSummary]
    .sort((a, b) => b.totalValue - a.totalValue)
    .map((s) => ({
      channel: s.channel,
      value: s.totalValue,
      share: totalValueSum ? s.totalValue / totalValueSum : 0,
    }));

  const liveCount = liveTotals?.totalTransactions ?? 0;
  const liveAmount = liveTotals?.totalAmount ?? 0;
  const avgTicket = liveCount ? liveAmount / liveCount : 0;
  const impactNotes: ImpactNote[] = [
    {
      icon: TrendingUp,
      title: "Business impact",
      body: `${formatNumber(liveCount)} transactions moved ${formatCurrency(
        liveAmount,
      )} in the selected scope. Average transaction amount was ${formatCurrency(avgTicket)}.`,
    },
    {
      icon: ShieldCheck,
      title: "Reliability",
      body: `Success held at ${formatPercent(
        successRateKpi?.value ?? 0,
        2,
      )}, with ${formatNumber(totalFailed)} failures and mean gateway latency of ${Math.round(
        meanLatency,
      )} ms.`,
    },
    {
      icon: Activity,
      title: "Settlement outlook",
      body: `The period closed at ${formatCurrency(
        Math.abs(netSettlement)
      )} ${netSettlement >= 0 ? "net inflow" : "net outflow"}. ${avgValueKpi?.helperText ?? ""}`,
    },
  ];

  const topMovementSummary = topMovement
    ? channelSummary.find((s) => s.channel === topMovement.channel)
    : undefined;
  const responseBrief =
    topMovement && topMovementSummary
      ? {
          channelName: CHANNELS[topMovement.channel]?.name ?? topMovement.channel,
          transactionsObserved: topMovementSummary.transactionCount,
          gatewayResponseMs: topMovementSummary.avgLatencyMs ?? 0,
          successRate: topMovementSummary.successRate,
          actionNeeded: topMovement.movementPts > 0,
        }
      : undefined;

  const alertTitle = topMovement
    ? `${CHANNELS[topMovement.channel]?.name ?? topMovement.channel} failure movement ${
        topMovement.movementPts >= 0 ? "+" : ""
      }${topMovement.movementPts.toFixed(2)} pts`
    : undefined;

  const templates: ReportTemplate[] = [
    {
      id: "pulse",
      title: "Source pulse",
      description: "Live counts and amounts per source, against the previous period.",
      includes: ["Total amount, transactions and average amount", "By source table with count and amount changes"],
      icon: TEMPLATE_ICONS.pulse,
      build: (author) =>
        liveTotals
          ? buildSourcePulseReport(
              {
                rows: platformRows,
                totals: { count: liveTotals.totalTransactions, amount: liveTotals.totalAmount },
                amountChange: liveAmountChange,
                countChange: liveCountChange,
                source,
                sourceLabel,
                range,
              },
              author,
            )
          : undefined,
    },
    {
      id: "daily",
      title: "Daily summary",
      description: "One row per day for the selected source.",
      includes: ["Totals and per-day averages", "Transactions, amount and average amount per day"],
      icon: TEMPLATE_ICONS.daily,
      build: (author) =>
        dailyQuery.data
          ? buildDayByDayReport(
              {
                rows: groupDays(liveDayRows(fullDays), "day"),
                granularity: "day",
                title: "Daily summary",
                channel: "all",
                platformLabel: sourceLabel,
                range,
              },
              author,
            )
          : undefined,
    },
    {
      id: "spikes",
      title: "Unusual days",
      description: "Days far above or below the source's typical day.",
      includes: ["Number of unusual days and the typical day", "Each spike or dip with its difference"],
      icon: TEMPLATE_ICONS.spikes,
      build: (author) =>
        dailyQuery.data
          ? buildUnusualDaysReport(
              {
                days: spikes.days,
                typical: spikes.typical,
                enoughData: spikes.enoughData,
                source,
                sourceLabel,
                range,
              },
              author,
            )
          : undefined,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="sticky -top-4 z-20 -mx-4 flex flex-col gap-3 border-b border-border bg-background px-4 py-3 sm:-top-6 sm:-mx-6 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base font-bold text-foreground sm:text-lg">Platform Pulse</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
              <span className="size-1.5 shrink-0 rounded-full bg-primary" />
              {sourceLabel}
            </span>
            <SampleDataBadge
              label="Partly sample data"
              title="Counts and amounts are live WSO2 data. Success rate, latency, flows and spike movements are still sample data."
            />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Executive briefings on platform movement, impact and emerging risk
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            items={SOURCE_ITEMS}
            value={source}
            onValueChange={(value) => setSource(value as Wso2Source)}
          >
            <SelectTrigger size="sm" className="w-44" aria-label="Source">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SOURCE_ITEMS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DateRangePicker range={range} onRangeChange={setRange} />
        </div>
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as ReportTab)}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="pulse">Monthly Pulse</TabsTrigger>
            <TabsTrigger value="impact">Monthly Impact</TabsTrigger>
            <TabsTrigger value="spikes">Spike Alerts</TabsTrigger>
            <TabsTrigger value="templates">Templates</TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => window.print()}>
              <FileText className="size-3.5" />
              PDF
            </Button>
            <Button
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => downloadPlatformCsv(platformRows)}
            >
              <Download className="size-3.5" />
              CSV
            </Button>
          </div>
        </div>

        <p className="mt-2 mb-4 text-xs text-muted-foreground">
          {formatDateRangeLabel(range)} &middot; {daysSelected} days selected
        </p>

        {(liveError || dailyQuery.error) && (
          <QueryErrorAlert
            className="mb-4"
            title="Live figures couldn't load"
            error={liveError ?? dailyQuery.error}
            isRetrying={liveQuery.isFetching || previousLiveQuery.isFetching || dailyQuery.isFetching}
            onRetry={() => {
              if (liveQuery.error) void liveQuery.refetch();
              if (previousLiveQuery.error) void previousLiveQuery.refetch();
              if (dailyQuery.error) void dailyQuery.refetch();
            }}
          />
        )}

        <TabsContent value="pulse" className="space-y-4">
          <ExecutiveBriefCard
            eyebrow="Monthly pulse · Executive brief"
            title={formatDateRangeLabel(range)}
            subtitle={`${sourceLabel} · Compared with the immediately preceding period`}
            bigValue={liveTotals ? formatAmountValue(liveTotals.totalAmount) : undefined}
            bigValueHelper="ETB moved in the selected period"
            changeLabel={
              liveAmountChange !== null
                ? `${formatSignedPercent(liveAmountChange)} vs previous period`
                : undefined
            }
            changePositive={(liveAmountChange ?? 0) >= 0}
            isLoading={isLiveLoading}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <ReportStatTile
              label="Transactions"
              value={liveTotals ? formatNumber(liveTotals.totalTransactions) : undefined}
              helperText={
                liveCountChange !== null ? `${formatSignedPercent(liveCountChange)} vs previous` : undefined
              }
              helperTone={(liveCountChange ?? 0) >= 0 ? "positive" : "negative"}
              isLoading={isLiveLoading}
            />
            <ReportStatTile
              label="Success rate"
              value={successRateKpi ? formatPercent(successRateKpi.value, 2) : undefined}
              helperText={`${formatNumber(successCount)} successful · ${SAMPLE_NOTE}`}
              isLoading={isLoading}
            />
            <ReportStatTile
              label="Active sources"
              value={String(platformRows.filter((row) => row.transactionCount > 0).length)}
              helperText={sourceLabel}
              isLoading={isLiveLoading}
            />
            <ReportStatTile
              label="Mean latency"
              value={`${Math.round(meanLatency)} ms`}
              helperText={`Gateway response time · ${SAMPLE_NOTE}`}
              isLoading={isLoading}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
            <ByPlatformTableCard rows={platformRows} isLoading={isLiveLoading} />
            <ExecutiveReadCard
              insights={{ narrative, growthLabel, flagLabel }}
              isLoading={isLiveLoading || isLoading}
            />
          </div>
        </TabsContent>

        <TabsContent value="impact" className="space-y-4">
          <ExecutiveBriefCard
            eyebrow="Monthly impact · Business review"
            title={formatDateRangeLabel(range)}
            subtitle={`${sourceLabel} · Business value, reach and reliability`}
            bigValue={liveTotals ? formatAmountValue(liveTotals.totalAmount) : undefined}
            bigValueHelper="ETB processed across the platform"
            changeLabel={
              liveAmountChange !== null
                ? `${formatSignedPercent(liveAmountChange)} vs previous period`
                : undefined
            }
            changePositive={(liveAmountChange ?? 0) >= 0}
            isLoading={isLiveLoading}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <ReportStatTile
              label="Transactions"
              value={liveTotals ? formatNumber(liveTotals.totalTransactions) : undefined}
              helperText={
                liveCountChange !== null ? `${formatSignedPercent(liveCountChange)} vs previous` : undefined
              }
              helperTone={(liveCountChange ?? 0) >= 0 ? "positive" : "negative"}
              isLoading={isLiveLoading}
            />
            <ReportStatTile
              label="Incoming amount (ETB)"
              value={formatAmountValue(incomingValueTotal)}
              helperText={`${formatNumber(incomingCountTotal)} transactions · ${SAMPLE_NOTE}`}
              isLoading={isLoading}
            />
            <ReportStatTile
              label="Outgoing amount (ETB)"
              value={formatAmountValue(outgoingValueTotal)}
              helperText={`${formatNumber(outgoingCountTotal)} transactions · ${SAMPLE_NOTE}`}
              isLoading={isLoading}
            />
            <ReportStatTile
              label="Net settlement (ETB)"
              value={formatAmountValue(Math.abs(netSettlement))}
              helperText={`${netSettlement >= 0 ? "Net inflow" : "Net outflow"} · ${SAMPLE_NOTE}`}
              isLoading={isLoading}
            />
          </div>

          <ChannelMixCard rows={channelMixRows} isLoading={isLoading} />

          <ImpactNotesRow notes={impactNotes} isLoading={isLoading} />
        </TabsContent>

        <TabsContent value="spikes" className="space-y-4">
          <SpikeAlertBanner
            title={spikeTitle}
            description="Each full day's transaction count is compared with the period's typical day (the median). Days far outside the usual day-to-day spread, and at least 20% off, are flagged."
            calm={spikes.enoughData && spikes.days.length === 0}
            isLoading={dailyQuery.isPending}
          />

          <SpikeDaysTableCard
            days={spikes.days}
            sourceLabel={sourceLabel}
            isLoading={dailyQuery.isPending}
            emptyMessage={
              spikes.enoughData
                ? "No unusual days in this period."
                : `Pick at least ${MIN_DAYS_FOR_SPIKES} full days.`
            }
          />

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <h2 className="text-sm font-semibold text-foreground">
              Failure-rate movement · {alertTitle ?? "by platform"}
            </h2>
            <SampleDataBadge />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
            <ChannelMovementsTableCard rows={movementRows} isLoading={isLoading} />
            <ResponseBriefCard brief={responseBrief} isLoading={isLoading} />
          </div>
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <ReportTemplatesTab templates={templates} isLoading={isLiveLoading || dailyQuery.isPending} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
