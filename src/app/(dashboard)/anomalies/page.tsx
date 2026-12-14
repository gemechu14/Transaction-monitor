"use client";

import { useState } from "react";
import { X } from "lucide-react";

import { AnomalyDaysTable } from "@/components/anomalies/anomaly-days-table";
import { AnomalySourcesTable } from "@/components/anomalies/anomaly-sources-table";
import { DateRangePicker } from "@/components/overview/date-range-picker";
import { FilterCards, type FilterCardItem } from "@/components/shared/filter-cards";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Wso2ChannelSource } from "@/config/wso2-sources";
import { useDailyTransactionsBySource } from "@/hooks";
import { analyseSources } from "@/lib/anomalies";
import { formatDateRangeLabel, getLastNDays, type DateRange } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import type { SpikeKind } from "@/lib/spikes";

export default function AnomaliesPage() {
  const [range, setRange] = useState<DateRange>(() => getLastNDays(30));
  const [kind, setKind] = useState<SpikeKind | null>(null);
  const [source, setSource] = useState<Wso2ChannelSource | null>(null);

  const daily = useDailyTransactionsBySource(range);
  const { summaries, days } = analyseSources(daily.bySource, range);

  const shownDays = days.filter(
    (day) => (!kind || day.kind === kind) && (!source || day.source === source),
  );
  const selectedName = summaries.find((row) => row.source === source)?.name;

  const kindCard = (id: SpikeKind, label: string, accentClassName: string): FilterCardItem<SpikeKind> => {
    const matching = days.filter((day) => day.kind === id);
    const sources = new Set(matching.map((day) => day.source)).size;
    return {
      id,
      label,
      value: `${formatNumber(matching.length)} ${matching.length === 1 ? "day" : "days"}`,
      sub: `across ${formatNumber(sources)} ${sources === 1 ? "source" : "sources"}`,
      accentClassName,
    };
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base font-bold text-foreground sm:text-lg">Anomalies</h1>
            <Badge variant="success">Live WSO2 data</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Days when a source&apos;s transaction count was far from its own typical day,{" "}
            {formatDateRangeLabel(range)}
          </p>
        </div>
        <DateRangePicker range={range} onRangeChange={setRange} />
      </div>

      {daily.error && (
        <QueryErrorAlert
          title="Some sources couldn't load"
          error={daily.error}
          isRetrying={daily.isFetching}
          onRetry={daily.refetchFailed}
        />
      )}

      <FilterCards
        label="Filter by type"
        items={[
          kindCard("spike", "Spikes", "bg-status-pending"),
          kindCard("dip", "Dips", "bg-status-failed"),
        ]}
        active={kind}
        onChange={setKind}
        isLoading={daily.isPending}
        loadingCount={2}
      />

      <AnomalySourcesTable
        rows={summaries}
        isLoading={daily.isPending}
        selectedSource={source ?? undefined}
        onSelect={(row) => setSource(row.source === source ? null : row.source)}
      />

      <AnomalyDaysTable
        days={shownDays}
        isLoading={daily.isPending}
        description="Newest first. A day is unusual when it is far outside the source's day-to-day spread and at least 20% off its typical day. Today is left out until it is over."
        toolbar={
          selectedName ? (
            <Button variant="outline" size="sm" onClick={() => setSource(null)}>
              {selectedName}
              <X />
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}
