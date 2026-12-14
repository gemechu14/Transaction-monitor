"use client";

import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CHANNELS, type ChannelId } from "@/config/channels";
import {
  formatAmountValue,
  formatNumber,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";
import { cn } from "@/lib/utils";

export interface PlatformRow {
  channel: ChannelId;
  transactionCount: number;
  totalValue: number;
  /** Fraction period-over-period change in transaction count. */
  change: number;
  /** Fraction 0-1. */
  successRate: number;
}

const channelName = (row: PlatformRow) => CHANNELS[row.channel]?.name ?? row.channel;

const COLUMNS: DataTableColumn<PlatformRow>[] = [
  {
    key: "platform",
    header: "Platform",
    value: channelName,
    cell: (row) => <span className="font-semibold text-foreground">{channelName(row)}</span>,
  },
  {
    key: "transactions",
    header: "Transactions",
    align: "right",
    value: (row) => row.transactionCount,
    cell: (row) => formatNumber(row.transactionCount),
    className: "text-foreground",
  },
  {
    key: "amount",
    header: "Amount (ETB)",
    align: "right",
    value: (row) => row.totalValue,
    cell: (row) => formatAmountValue(row.totalValue),
    className: "text-foreground",
  },
  {
    key: "change",
    header: "Change",
    align: "right",
    value: (row) => row.change,
    cell: (row) => (
      <span className={cn("font-medium", row.change >= 0 ? "text-status-success" : "text-status-failed")}>
        {formatSignedPercent(row.change)}
      </span>
    ),
  },
  {
    key: "success",
    header: "Success",
    align: "right",
    value: (row) => row.successRate,
    cell: (row) => formatPercent(row.successRate, 2),
    className: "text-foreground",
  },
];

export function ByPlatformTableCard({
  rows,
  isLoading,
}: {
  rows: PlatformRow[];
  isLoading?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>By platform</CardTitle>
        <CardDescription>Traffic, amount, period movement and reliability</CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          label="By platform"
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.channel}
          isLoading={isLoading}
          loadingRows={6}
          empty="No platform figures for this period"
        />
      </CardContent>
    </Card>
  );
}
