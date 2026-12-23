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
import { CHANNELS } from "@/config/channels";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ReconciliationSummary } from "@/types/api";

const channelName = (row: ReconciliationSummary) => CHANNELS[row.channel]?.name ?? row.channel;

const COLUMNS: DataTableColumn<ReconciliationSummary>[] = [
  {
    key: "channel",
    header: "Channel",
    fixed: true,
    value: channelName,
    cell: channelName,
    className: "font-medium text-foreground",
  },
  {
    key: "inflow",
    header: "Inflow",
    align: "right",
    value: (row) => row.inflow,
    cell: (row) => formatCurrency(row.inflow),
    className: "text-primary",
  },
  {
    key: "outflow",
    header: "Outflow",
    align: "right",
    value: (row) => row.outflow,
    cell: (row) => formatCurrency(row.outflow),
  },
  {
    key: "net",
    header: "Net position",
    align: "right",
    value: (row) => row.netPosition,
    cell: (row) => (
      <span className={cn("font-medium", row.netPosition < 0 ? "text-status-failed" : "text-foreground")}>
        {row.netPosition < 0 ? "-" : ""}
        {formatCurrency(Math.abs(row.netPosition))}
      </span>
    ),
  },
  {
    key: "pending",
    header: "Pending",
    align: "right",
    value: (row) => row.pendingCount,
    cell: (row) => formatNumber(row.pendingCount),
  },
  {
    key: "reversed",
    header: "Reversed",
    align: "right",
    value: (row) => row.reversedCount,
    cell: (row) => formatNumber(row.reversedCount),
  },
  {
    key: "match",
    header: "Match rate",
    align: "right",
    value: (row) => row.matchRate,
    cell: (row) => formatPercent(row.matchRate, 2),
  },
  {
    key: "state",
    header: "State",
    // "Review" sorts before "Reconciled".
    value: (row) => (row.state === "review" ? 0 : 1),
    cell: (row) =>
      row.state === "review" ? <Badge variant="warning">Review</Badge> : <Badge variant="success">Reconciled</Badge>,
  },
];

export function PerChannelReconciliationTable({
  data,
  isLoading,
  selectedChannel,
  onRowClick,
}: {
  data: ReconciliationSummary[];
  isLoading?: boolean;
  /** Highlights this channel's row. */
  selectedChannel?: string;
  onRowClick?: (row: ReconciliationSummary) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Per-channel reconciliation</CardTitle>
        <CardDescription>
          Exception exposure is the value of pending and reversed items awaiting settlement
        </CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          label="Per-channel reconciliation"
          columns={COLUMNS}
          rows={data}
          rowKey={(row) => row.channel}
          isLoading={isLoading}
          loadingRows={8}
          columnMenu
          onRowClick={onRowClick}
          rowLabel={channelName}
          rowClassName={(row) => (row.channel === selectedChannel ? "bg-muted" : undefined)}
          empty="No reconciliation figures for this period"
        />
      </CardContent>
    </Card>
  );
}
