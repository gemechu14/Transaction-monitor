"use client";

import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { SourceAnomalySummary } from "@/lib/anomalies";
import { formatDateLabel } from "@/lib/date";
import { formatNumber, formatSignedPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

const COLUMNS: DataTableColumn<SourceAnomalySummary>[] = [
  {
    key: "source",
    header: "Source",
    value: (row) => row.name,
    cell: (row) => <span className="font-medium text-foreground">{row.name}</span>,
  },
  {
    key: "unusual",
    header: "Unusual days",
    align: "right",
    value: (row) => row.unusualDays,
    cell: (row) =>
      row.enoughData ? (
        <span className={cn("font-medium", row.unusualDays ? "text-foreground" : "text-muted-foreground")}>
          {formatNumber(row.unusualDays)}
        </span>
      ) : (
        <span className="text-muted-foreground">Too few days</span>
      ),
  },
  {
    key: "spikes",
    header: "Spikes",
    align: "right",
    value: (row) => row.spikes,
    cell: (row) => formatNumber(row.spikes),
  },
  {
    key: "dips",
    header: "Dips",
    align: "right",
    value: (row) => row.dips,
    cell: (row) => formatNumber(row.dips),
  },
  {
    key: "typical",
    header: "Typical day",
    align: "right",
    value: (row) => row.typical,
    cell: (row) => formatNumber(Math.round(row.typical)),
    className: "text-muted-foreground",
  },
  {
    key: "biggest",
    header: "Biggest difference",
    align: "right",
    value: (row) => (row.biggest ? Math.abs(row.biggest.deviation) : null),
    cell: (row) =>
      row.biggest ? (
        <span
          className={cn(
            "font-medium",
            row.biggest.kind === "spike" ? "text-status-pending" : "text-status-failed",
          )}
        >
          {formatSignedPercent(row.biggest.deviation)}
        </span>
      ) : (
        "—"
      ),
  },
  {
    key: "last",
    header: "Last unusual day",
    value: (row) => row.lastUnusual ?? null,
    cell: (row) => (row.lastUnusual ? formatDateLabel(row.lastUnusual) : "—"),
    className: "whitespace-nowrap text-muted-foreground",
  },
];

export function AnomalySourcesTable({
  rows,
  isLoading,
  selectedSource,
  onSelect,
}: {
  rows: SourceAnomalySummary[];
  isLoading?: boolean;
  selectedSource?: string;
  onSelect: (row: SourceAnomalySummary) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>By source</CardTitle>
        <CardDescription>
          Each source against its own typical day. Click a source to see only its unusual days.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          label="Anomalies by source"
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.source}
          rowLabel={(row) => row.name}
          isLoading={isLoading}
          loadingRows={8}
          defaultSort={{ key: "unusual", direction: "desc" }}
          onRowClick={onSelect}
          rowClassName={(row) => (row.source === selectedSource ? "bg-muted" : undefined)}
          empty="No source had transactions in this period."
        />
      </CardContent>
    </Card>
  );
}
