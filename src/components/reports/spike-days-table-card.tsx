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
import { formatDateLabel } from "@/lib/date";
import { formatAmountValue, formatNumber, formatSignedPercent } from "@/lib/format";
import type { SpikeDay } from "@/lib/spikes";
import { cn } from "@/lib/utils";

const COLUMNS: DataTableColumn<SpikeDay>[] = [
  {
    key: "date",
    header: "Day",
    value: (day) => day.date,
    cell: (day) => <span className="font-medium text-foreground">{formatDateLabel(day.date)}</span>,
  },
  {
    key: "kind",
    header: "Type",
    value: (day) => day.kind,
    cell: (day) =>
      day.kind === "spike" ? (
        <Badge variant="warning">Spike</Badge>
      ) : (
        <Badge variant="destructive">Dip</Badge>
      ),
  },
  {
    key: "count",
    header: "Transactions",
    align: "right",
    value: (day) => day.count,
    cell: (day) => formatNumber(day.count),
    className: "text-foreground",
  },
  {
    key: "typical",
    header: "Typical day",
    align: "right",
    value: (day) => day.typical,
    cell: (day) => formatNumber(Math.round(day.typical)),
    className: "text-muted-foreground",
  },
  {
    key: "deviation",
    header: "Difference",
    align: "right",
    value: (day) => day.deviation,
    cell: (day) => (
      <span className={cn("font-medium", day.kind === "spike" ? "text-status-pending" : "text-status-failed")}>
        {formatSignedPercent(day.deviation)}
      </span>
    ),
  },
  {
    key: "amount",
    header: "Amount (ETB)",
    align: "right",
    value: (day) => day.value,
    cell: (day) => formatAmountValue(day.value),
  },
];

export function SpikeDaysTableCard({
  days,
  sourceLabel,
  isLoading,
  emptyMessage,
}: {
  days: SpikeDay[];
  sourceLabel: string;
  isLoading?: boolean;
  emptyMessage: string;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>Unusual days</CardTitle>
          <Badge variant="success">Live WSO2 data</Badge>
        </div>
        <CardDescription>
          {sourceLabel}: days whose transaction count was far above or below the period&apos;s
          typical day
        </CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          label="Unusual days"
          columns={COLUMNS}
          rows={days}
          rowKey={(day) => day.date}
          isLoading={isLoading}
          loadingRows={5}
          empty={emptyMessage}
        />
      </CardContent>
    </Card>
  );
}
