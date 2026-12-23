"use client";

import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CHANNELS } from "@/config/channels";
import { formatCurrencyFull } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ReconciliationSources, ReconciliationSummary } from "@/types/api";

type Row = ReconciliationSummary & { sources: ReconciliationSources };

const channelName = (row: Row) => CHANNELS[row.channel]?.name ?? row.channel;

/** Hub minus the other side, in full: "short" when the other side has less, "over" when more. */
function Gap({ value }: { value: number }) {
  const rounded = Math.round(value * 100) / 100;
  if (rounded === 0) return <span className="text-muted-foreground">Matched</span>;
  return (
    <span className={cn("font-medium", rounded > 0 ? "text-status-failed" : "text-status-pending")}>
      {formatCurrencyFull(Math.abs(rounded))} {rounded > 0 ? "short" : "over"}
    </span>
  );
}

const COLUMNS: DataTableColumn<Row>[] = [
  {
    key: "channel",
    header: "Channel",
    value: channelName,
    cell: channelName,
    className: "font-medium text-foreground",
  },
  {
    key: "hub",
    header: "Hub (WSO2)",
    align: "right",
    value: (row) => row.sources.hub,
    cell: (row) => formatCurrencyFull(row.sources.hub),
  },
  {
    key: "channelReported",
    header: "Channel reported",
    align: "right",
    value: (row) => row.sources.channel,
    cell: (row) => formatCurrencyFull(row.sources.channel),
  },
  {
    key: "core",
    header: "Core banking",
    align: "right",
    value: (row) => row.sources.core,
    cell: (row) => formatCurrencyFull(row.sources.core),
  },
  {
    key: "channelGap",
    header: "Gap: hub vs channel",
    align: "right",
    value: (row) => row.sources.hub - row.sources.channel,
    cell: (row) => <Gap value={row.sources.hub - row.sources.channel} />,
  },
  {
    key: "coreGap",
    header: "Gap: hub vs core",
    align: "right",
    value: (row) => row.sources.hub - row.sources.core,
    cell: (row) => <Gap value={row.sources.hub - row.sources.core} />,
  },
];

/** Hub, channel and core banking totals side by side, with the gaps between them. */
export function ThreeWayComparisonCard({
  data,
  isLoading,
}: {
  data: ReconciliationSummary[];
  isLoading?: boolean;
}) {
  const rows = data.filter((row): row is Row => row.sources !== undefined);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Three-way comparison</CardTitle>
        <CardDescription>
          Gross value as the hub, the channel and core banking each recorded it. A gap means
          one side is short of the hub.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          label="Three-way comparison"
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.channel}
          isLoading={isLoading}
          loadingRows={6}
          defaultSort={{ key: "coreGap", direction: "desc" }}
          empty="No three-way figures for this period"
        />
      </CardContent>
    </Card>
  );
}
