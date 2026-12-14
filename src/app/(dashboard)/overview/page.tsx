"use client";

import { useMemo, useState } from "react";
import { Layers, X } from "lucide-react";

// import { AnomalyFlagsCard } from "@/components/overview/anomaly-flags-card";
import { ChannelPerformanceCard } from "@/components/overview/channel-performance-card";
import { DailyTransactionsCard } from "@/components/overview/daily-transactions-card";
import { DistributionByChannelCard } from "@/components/overview/distribution-card";
// import { LatencyCard } from "@/components/overview/latency-card";
import { OverviewKpiGrid } from "@/components/overview/overview-kpi-grid";
import { PeriodPicker } from "@/components/overview/period-picker";
import { ExportMenu } from "@/components/reports/export-menu";
import { buildOverviewReport } from "@/components/reports/report-builders";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
// import { StatusDistributionCard } from "@/components/overview/status-distribution-card";
// import { TopFailingChannelsCard } from "@/components/overview/top-failing-channels-card";
import { ValueMixCard } from "@/components/overview/value-mix-card";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { usePeriod } from "@/components/providers/period-provider";
import type { ChannelId } from "@/config/channels";
import { SourceOption } from "@/components/sources/source-option";
import { WSO2_SOURCE_LABELS, WSO2_SOURCES, type Wso2Source } from "@/config/wso2-sources";
import { useAllAdvanced, useDailyTransaction, useMe, useOverviewDataset } from "@/hooks";
import {
  LIVE_KPI_IDS,
  applyLiveTotals,
  computeOverview,
  dailySeries,
  formatRangeLabel,
  pickSourceTotals,
  sourceRows,
} from "@/lib/overview";

const USER_VISIBLE_KPI_IDS = new Set(["total-value", "total-volume", "avg-value"]);

export default function OverviewPage() {
  // Shared across pages; kept until the user picks another period.
  const { period, setPeriod } = usePeriod();
  // `source` (the dropdown, or a click on the distribution card) drives the live
  // WSO2 totals. The sample dataset no longer has a channel filter, so it stays on "all".
  const [source, setSource] = useState<Wso2Source>("all");
  const channel: ChannelId | "all" = "all";

  const meQuery = useMe();
  const isAdmin = meQuery.data?.user.role === "ADMIN";

  const datasetQuery = useOverviewDataset();
  const dataset = datasetQuery.data;
  // One call per period returns every source, so switching source needs no refetch.
  const totalsQuery = useAllAdvanced({ startDate: period.range.from, endDate: period.range.to });
  const isLoading = datasetQuery.isLoading || !dataset;

  const view = useMemo(
    () => (dataset ? computeOverview(dataset, period.range, channel) : undefined),
    [dataset, period.range, channel],
  );

  const kpis = applyLiveTotals(
    (view?.kpis ?? []).filter((kpi) => isAdmin || USER_VISIBLE_KPI_IDS.has(kpi.id)),
    pickSourceTotals(totalsQuery.data, source),
    period.range,
    totalsQuery.error?.message,
  );
  const platformLabel = WSO2_SOURCE_LABELS[source];
  // Same query (and cache) as the Channels day-by-day table.
  const dailyQuery = useDailyTransaction({ startDate: period.range.from, endDate: period.range.to, source });
  const series = useMemo(() => dailySeries(dailyQuery.data, period.range), [dailyQuery.data, period.range]);
  const chartSubtitle = `${platformLabel}, ${formatRangeLabel(period.range)}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          {/* Page title hidden for now.
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-foreground">
            Transaction monitoring overview
          </h2> */}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft py-1 pr-2 pl-2.5 text-xs font-medium text-primary-strong">
            <span className="size-1.5 shrink-0 rounded-full bg-primary" />
            {platformLabel}
            {source !== "all" && (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => setSource("all")}
                aria-label="Show all sources"
                className="-mr-0.5 size-4 rounded-full text-primary-strong hover:bg-primary/15 hover:text-primary-strong"
              >
                <X className="size-3" />
              </Button>
            )}
          </span>
        </div>

        {/* On phones: source across the full width, then period and export on one row. */}
        <div className="flex flex-wrap items-center gap-2 max-[620px]:grid max-[620px]:w-full max-[620px]:grid-cols-[minmax(0,1fr)_auto]">
          <SearchableSelect
            aria-label="Source"
            items={WSO2_SOURCES}
            value={source}
            onValueChange={(value) => setSource(value as Wso2Source)}
            getLabel={(id) => WSO2_SOURCE_LABELS[id as Wso2Source]}
            renderItem={(id) => <SourceOption source={id as Wso2Source} />}
            placeholder="Search sources…"
            emptyMessage="No source matches"
            leading={<Layers className="size-4 text-primary-strong" />}
            className="w-48 px-3.5 max-[620px]:col-span-2 max-[620px]:w-full"
          />
          <div className="min-w-0 max-[620px]:[&>button]:w-full">
            <PeriodPicker value={period} onChange={setPeriod} dataFrom={dataset?.from} size="sm" />
          </div>
          <ExportMenu
            // The export holds only live API figures, so it waits for (and needs) the totals.
            disabled={!totalsQuery.data}
            getReport={(author) =>
              totalsQuery.data
                ? buildOverviewReport(
                    {
                      rows: sourceRows(totalsQuery.data),
                      kpis: kpis.filter((kpi) => LIVE_KPI_IDS.has(kpi.id)),
                      source,
                      sourceLabel: platformLabel,
                      range: period.range,
                    },
                    author,
                  )
                : undefined
            }
          />
        </div>
      </div>

      {(totalsQuery.error || dailyQuery.error) && (
        <QueryErrorAlert
          title="Some figures couldn't load"
          error={totalsQuery.error ?? dailyQuery.error}
          isRetrying={totalsQuery.isFetching || dailyQuery.isFetching}
          onRetry={() => {
            if (totalsQuery.error) void totalsQuery.refetch();
            if (dailyQuery.error) void dailyQuery.refetch();
          }}
        />
      )}

      <OverviewKpiGrid
        kpis={kpis}
        isLoading={isLoading}
        loadingIds={totalsQuery.isPending ? LIVE_KPI_IDS : undefined}
        skeletonCount={isAdmin ? 6 : USER_VISIBLE_KPI_IDS.size}
      />

      <DailyTransactionsCard
        series={series}
        subtitle={chartSubtitle}
        emptyMessage={
          dailyQuery.error ? "Daily figures couldn't load." : "No transactions in this period."
        }
        isLoading={dailyQuery.isPending}
      />

      {/* Side by side: one card ranks channels by value, the other by transactions. */}
      <div className="grid grid-cols-1 gap-4 min-[1101px]:grid-cols-2">
        {(["value", "volume"] as const).map((metric) => (
          <ChannelPerformanceCard
            key={metric}
            metric={metric}
            data={sourceRows(totalsQuery.data)}
            range={period.range}
            selected={source}
            onSelect={setSource}
            isLoading={totalsQuery.isPending}
            errorMessage={totalsQuery.error?.message}
          />
        ))}
      </div>

      {isAdmin && (
        <>

          <div className="grid grid-cols-1 gap-4 min-[1101px]:grid-cols-2">
            <DistributionByChannelCard
              data={sourceRows(totalsQuery.data)}
              range={period.range}
              selected={source}
              onSelect={setSource}
              isLoading={totalsQuery.isPending}
              errorMessage={totalsQuery.error?.message}
            />
            {/* Status card hidden: allAdvanced has no success/failed/reversed/pending figures.
            <StatusDistributionCard data={dataset?.status} isLoading={isLoading} /> */}
            <ValueMixCard
              data={sourceRows(totalsQuery.data)}
              range={period.range}
              isLoading={totalsQuery.isPending}
              errorMessage={totalsQuery.error?.message}
            />
          </div>

          {/* Hidden for now: latency, failing channels and anomaly flags are still sample data.
          <div className="grid grid-cols-1 gap-3 min-[901px]:grid-cols-2 min-[1181px]:grid-cols-3">
            <LatencyCard data={dataset?.channels ?? []} isLoading={isLoading} />
            <TopFailingChannelsCard data={dataset?.failing ?? []} isLoading={isLoading} />
            <AnomalyFlagsCard
              data={dataset?.anomalies ?? []}
              isLoading={isLoading}
              className="min-[901px]:max-[1180px]:col-span-2"
            />
          </div> */}
        </>
      )}
    </div>
  );
}
