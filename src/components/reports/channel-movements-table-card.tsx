"use client";

import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CHANNELS, type ChannelId } from "@/config/channels";
import { formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface MovementRow {
  channel: ChannelId;
  /** Fraction 0-1. */
  baseline: number;
  /** Fraction 0-1. */
  observed: number;
  movementPts: number;
  status: "investigate" | "normal";
}

const channelName = (row: MovementRow) => CHANNELS[row.channel]?.name ?? row.channel;

const COLUMNS: DataTableColumn<MovementRow>[] = [
  {
    key: "channel",
    header: "Channel",
    value: channelName,
    cell: channelName,
    className: "font-medium text-foreground",
  },
  {
    key: "baseline",
    header: "Baseline",
    align: "right",
    value: (row) => row.baseline,
    cell: (row) => formatPercent(row.baseline, 2),
    className: "text-muted-foreground",
  },
  {
    key: "observed",
    header: "Observed",
    align: "right",
    value: (row) => row.observed,
    cell: (row) => formatPercent(row.observed, 2),
    className: "text-foreground",
  },
  {
    key: "movement",
    header: "Movement",
    align: "right",
    value: (row) => row.movementPts,
    cell: (row) => (
      <span className={cn("font-medium", row.movementPts >= 0 ? "text-status-failed" : "text-status-success")}>
        {row.movementPts >= 0 ? "+" : ""}
        {row.movementPts.toFixed(2)} pts
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    // "Investigate" sorts before "Normal".
    value: (row) => (row.status === "investigate" ? 0 : 1),
    cell: (row) =>
      row.status === "investigate" ? (
        <Badge variant="destructive">Investigate</Badge>
      ) : (
        <Badge variant="outline" className="text-muted-foreground">
          Normal
        </Badge>
      ),
  },
];

export function ChannelMovementsTableCard({
  rows,
  isLoading,
}: {
  rows: MovementRow[];
  isLoading?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Observed channel movements</CardTitle>
        <CardDescription>Current failure rate compared with baseline</CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          label="Observed channel movements"
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.channel}
          isLoading={isLoading}
          loadingRows={5}
          empty="No channel movements for this period"
        />
      </CardContent>
    </Card>
  );
}
