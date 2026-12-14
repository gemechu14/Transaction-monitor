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
import { formatAmountValue, formatNumber, formatSignedPercent } from "@/lib/format";
import type { LiveSourceRow } from "@/lib/reports-live";
import { cn } from "@/lib/utils";

function Change({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted-foreground">New</span>;
  return (
    <span className={cn("font-medium", value >= 0 ? "text-status-success" : "text-status-failed")}>
      {formatSignedPercent(value)}
    </span>
  );
}

const COLUMNS: DataTableColumn<LiveSourceRow>[] = [
  {
    key: "platform",
    header: "Source",
    value: (row) => row.name,
    cell: (row) => <span className="font-semibold text-foreground">{row.name}</span>,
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
    header: "Count change",
    align: "right",
    value: (row) => row.change,
    cell: (row) => <Change value={row.change} />,
  },
  {
    key: "amountChange",
    header: "Amount change",
    align: "right",
    value: (row) => row.amountChange,
    cell: (row) => <Change value={row.amountChange} />,
  },
];

export function ByPlatformTableCard({
  rows,
  isLoading,
}: {
  rows: LiveSourceRow[];
  isLoading?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>By source</CardTitle>
          <Badge variant="success">Live WSO2 data</Badge>
        </div>
        <CardDescription>Transactions and amount, against the previous period of equal length</CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          label="By source"
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.source}
          isLoading={isLoading}
          loadingRows={6}
          empty="No transactions for this period"
        />
      </CardContent>
    </Card>
  );
}
