"use client";

import { useMemo, useState } from "react";
import { ArrowDownWideNarrow, Layers, X } from "lucide-react";

import {
  ChannelCardsSkeleton,
  ChannelFocusGrid,
  ChannelRankingGrid,
  RankChips,
} from "@/components/channels/channel-cards";
import { DayByDayCard } from "@/components/channels/day-by-day-card";
import { PeriodPicker } from "@/components/overview/period-picker";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
// Export is disabled for now; restore these imports with the menu below.
// import { ExportMenu } from "@/components/reports/export-menu";
// import { buildChannelsReport } from "@/components/reports/report-builders";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePeriod } from "@/components/providers/period-provider";
import type { ChannelId } from "@/config/channels";
import { SourceOption } from "@/components/sources/source-option";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { WSO2_SOURCE_LABELS, WSO2_SOURCES, type Wso2Source } from "@/config/wso2-sources";
import { useAllAdvanced, useDailyTransaction, useOverviewDataset } from "@/hooks";
import {
  LIVE_RANK_ITEMS,
  computeSourceStats,
  liveDayRows,
  sourceRanks,
  type LiveRankMetric,
} from "@/lib/channels";
import { countDays, dailySeries, sourceRows } from "@/lib/overview";
import { cn } from "@/lib/utils";

export default function ChannelsPage() {
  // Shared across pages; kept until the user picks another period.
  const { period, setPeriod } = usePeriod();
  // `source` drives the live cards and the day-by-day table.
  const [source, setSource] = useState<Wso2Source>("all");
  const channel: ChannelId | "all" = "all";
  // Every role ranks by value by default, matching the Overview.
  const [rankBy, setRankBy] = useState<LiveRankMetric>("value");

  // Same query (and cache) as the Overview: one call per period, every source in it.
  const totalsQuery = useAllAdvanced({ startDate: period.range.from, endDate: period.range.to });
  const live = useMemo(() => computeSourceStats(sourceRows(totalsQuery.data)), [totalsQuery.data]);
  const selected = source === "all" ? undefined : live.stats.find((s) => s.source === source);

  // Only for the period picker's earliest date.
  const dataset = useOverviewDataset().data;

  const dailyQuery = useDailyTransaction({ startDate: period.range.from, endDate: period.range.to, source });
  const days = useMemo(
    () => liveDayRows(dailySeries(dailyQuery.data, period.range)),
    [dailyQuery.data, period.range],
  );
  const daysEmptyMessage = dailyQuery.error
    ? "Daily figures couldn't load."
    : "No transactions in this period.";

  const sourceLabel = WSO2_SOURCE_LABELS[source];

  return (
    // `inter-ui`: Inter at the same line height as the Overview channel cards.
    <div className="inter-ui space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          {/* Page title hidden for now.
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-foreground">Channel performance</h2> */}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft py-1 pr-2 pl-2.5 text-xs font-medium text-primary-strong">
            <span className="size-1.5 shrink-0 rounded-full bg-primary" />
            {sourceLabel}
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

        {/* On phones: source and ranking side by side, then the period across the full width. */}
        <div className="flex flex-wrap items-center gap-2 max-[620px]:grid max-[620px]:w-full max-[620px]:grid-cols-2">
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
            className={cn("w-48 px-3.5 max-[620px]:w-full", source !== "all" && "max-[620px]:col-span-2")}
          />
          {source === "all" && (
            <Select items={LIVE_RANK_ITEMS} value={rankBy} onValueChange={(value) => setRankBy(value as LiveRankMetric)}>
              <SelectTrigger
                aria-label="Rank channels by"
                className="w-[204px] gap-1.5 rounded-[10px] bg-card px-3 data-[size=default]:h-10 max-[620px]:w-full"
              >
                <ArrowDownWideNarrow className="size-4 text-primary-strong" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(LIVE_RANK_ITEMS) as LiveRankMetric[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {LIVE_RANK_ITEMS[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <div className="min-w-0 max-[620px]:col-span-2 max-[620px]:[&>button]:w-full">
            <PeriodPicker value={period} onChange={setPeriod} dataFrom={dataset?.from} size="sm" />
          </div>
          {/* <ExportMenu
            disabled={isLoading || !view}
            getReport={(author) =>
              dataset && view
                ? buildChannelsReport(
                    { dataset, view, channel, rankBy, platformLabel, range: period.range },
                    author,
                  )
                : undefined
            }
          /> */}
        </div>
      </div>

      {(totalsQuery.error || dailyQuery.error) && (
        <QueryErrorAlert
          title={totalsQuery.error ? "Channel figures couldn't load" : "Daily figures couldn't load"}
          error={totalsQuery.error ?? dailyQuery.error}
          isRetrying={totalsQuery.isFetching || dailyQuery.isFetching}
          onRetry={() => {
            if (totalsQuery.error) void totalsQuery.refetch();
            if (dailyQuery.error) void dailyQuery.refetch();
          }}
        />
      )}

      {totalsQuery.isPending ? (
        <ChannelCardsSkeleton ranking={source === "all"} />
      ) : live.stats.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
          {totalsQuery.error ? "Channel figures couldn't load." : "No channel figures for this period"}
        </p>
      ) : selected ? (
        <div className="space-y-4">
          <ChannelFocusGrid selected={selected} platform={live.platform} periodDays={countDays(period.range)} />
          <RankChips ranks={sourceRanks(live.stats, selected.source)} total={live.stats.length} />
        </div>
      ) : (
        <ChannelRankingGrid stats={live.stats} rankBy={rankBy} />
      )}

      <DayByDayCard
        rows={days}
        channel={channel}
        platformLabel={sourceLabel}
        range={period.range}
        periodDays={countDays(period.range)}
        emptyMessage={daysEmptyMessage}
        isLoading={dailyQuery.isPending}
      />
    </div>
  );
}
