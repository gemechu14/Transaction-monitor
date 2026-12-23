"use client";

import type { ReactNode } from "react";

import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AnomalyDay } from "@/lib/anomalies";
import { formatDateLabel } from "@/lib/date";
import { formatAmountValue, formatNumber, formatSignedPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

const COLUMNS: DataTableColumn<AnomalyDay>[] = [
  {
    key: "date",
    header: "Day",
    value: (day) => day.date,
    cell: (day) => <span className="whitespace-nowrap">{formatDateLabel(day.date)}</span>,
  },
  {
    key: "source",
    header: "Source",
    value: (day) => day.name,
    cell: (day) => <span className="font-medium text-foreground">{day.name}</span>,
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

export function AnomalyDaysTable({
  days,
  isLoading,
  description,
  toolbar,
}: {
  days: AnomalyDay[];
  isLoading?: boolean;
  description: string;
  /** e.g. the active source filter with a clear button. */
  toolbar?: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Unusual days</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          label="Unusual days"
          columns={COLUMNS}
          rows={days}
          rowKey={(day) => `${day.source}-${day.date}`}
          isLoading={isLoading}
          loadingRows={6}
          toolbar={toolbar}
          empty="No unusual days match."
        />
      </CardContent>
    </Card>
  );
}
