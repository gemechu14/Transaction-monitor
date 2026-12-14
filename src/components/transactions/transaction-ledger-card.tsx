"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, FileText, Search, X } from "lucide-react";

import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { DebouncedInput } from "@/components/shared/debounced-input";
import { FilterCards, type FilterCardItem } from "@/components/shared/filter-cards";
import { StatusBadge } from "@/components/shared/status-badge";
import { TransactionDetailPanel } from "@/components/transactions/transaction-detail-panel";
import { TransactionFailuresTable } from "@/components/transactions/transaction-failures-table";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CHANNEL_LIST, CHANNELS } from "@/config/channels";
import { STATUS_CONFIG, STATUS_LIST, type TransactionStatus } from "@/config/status";
import { getTransactions } from "@/lib/api/endpoints";
import { formatDateTimeUTC, type DateRange } from "@/lib/date";
import { formatCurrencyFull, formatNumber, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  LEDGER_DEFAULT_PAGE_SIZE,
  parseLedgerFilters,
} from "@/lib/validation/transaction-filters";
import {
  useSearchParamsState,
  useTransaction,
  useTransactions,
  useTransactionStatusCounts,
  type SearchParamChanges,
} from "@/hooks";
import type { Transaction } from "@/types/api";

const EXPORT_PAGE_SIZE = 2000;

type DirectionFilter = "both" | "in" | "out";

const DIRECTION_LABEL: Record<Transaction["direction"], string> = {
  in: "Incoming",
  out: "Outgoing",
};

const CHANNEL_ITEMS: Record<string, string> = {
  all: "All channels",
  ...Object.fromEntries(CHANNEL_LIST.map((c) => [c.id, c.name])),
};

const DIRECTION_ITEMS: Record<DirectionFilter, string> = {
  both: "In & out",
  in: "In",
  out: "Out",
};

const EXPORT_COLUMNS = [
  "Transaction ID",
  "Reference",
  "Timestamp (UTC)",
  "Channel",
  "Direction",
  "Amount",
  "Currency",
  "Status",
  "Counterparty",
  "Latency (ms)",
] as const;

function transactionToRow(t: Transaction): (string | number)[] {
  return [
    t.id,
    t.reference,
    formatDateTimeUTC(t.createdAt),
    CHANNELS[t.channel]?.name ?? t.channel,
    DIRECTION_LABEL[t.direction],
    t.amount.toFixed(2),
    t.currency,
    STATUS_CONFIG[t.status].label,
    t.counterparty,
    t.latencyMs,
  ];
}

function downloadTransactionsCsv(rows: Transaction[]) {
  const lines = rows.map((t) =>
    transactionToRow(t)
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(","),
  );
  const csv = [EXPORT_COLUMNS.join(","), ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "transaction-ledger.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function openTransactionsPrintView(rows: Transaction[], range: DateRange, total: number) {
  const win = window.open("", "_blank");
  if (!win) return;

  const bodyRows = rows
    .map((t) => {
      const cells = transactionToRow(t);
      return `<tr>${cells
        .map(
          (cell, index) =>
            `<td${index === 5 || index === 9 ? ' style="text-align:right"' : ""}>${cell}</td>`,
        )
        .join("")}</tr>`;
    })
    .join("");

  win.document.write(`<!doctype html>
<html>
<head>
<title>Transaction ledger</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; padding: 24px; color: #1D2939; }
  h1 { font-size: 18px; margin: 0 0 4px; }
  p { color: #667085; font-size: 12px; margin: 0 0 16px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th, td { border-bottom: 1px solid #E4E7EC; padding: 6px 8px; text-align: left; white-space: nowrap; }
  th { background: #F9FAFB; font-weight: 600; }
</style>
</head>
<body>
  <h1>Transaction Ledger</h1>
  <p>${total.toLocaleString()} records &middot; ${range.from} to ${range.to}</p>
  <table>
    <thead><tr>${EXPORT_COLUMNS.map((c) => `<th>${c}</th>`).join("")}</tr></thead>
    <tbody>${bodyRows}</tbody>
  </table>
</body>
</html>`);
  win.document.close();
  win.focus();
  win.print();
}

const COLUMNS: DataTableColumn<Transaction>[] = [
  {
    key: "id",
    header: "Transaction ID",
    cell: (t) => <span className="font-medium text-foreground">{t.id}</span>,
  },
  {
    key: "createdAt",
    header: "Timestamp (UTC)",
    className: "text-muted-foreground",
    cell: (t) => formatDateTimeUTC(t.createdAt),
  },
  { key: "channel", header: "Channel", cell: (t) => CHANNELS[t.channel]?.name ?? t.channel },
  {
    key: "direction",
    header: "Direction",
    className: "text-muted-foreground",
    cell: (t) => DIRECTION_LABEL[t.direction],
  },
  {
    key: "amount",
    header: "Amount",
    align: "right",
    className: "font-medium text-foreground",
    cell: (t) => formatCurrencyFull(t.amount, t.currency),
  },
  { key: "status", header: "Status", cell: (t) => <StatusBadge status={t.status} /> },
  {
    key: "counterparty",
    header: "Counterparty",
    className: "text-muted-foreground",
    cell: (t) => t.counterparty,
  },
  {
    key: "latency",
    header: "Latency",
    align: "right",
    className: "text-muted-foreground",
    cell: (t) => `${t.latencyMs} ms`,
  },
];

export function TransactionLedgerCard({ range }: { range: DateRange }) {
  const [searchParams, updateParams] = useSearchParamsState();
  const filters = useMemo(() => parseLedgerFilters(searchParams), [searchParams]);
  const [isExporting, setIsExporting] = useState<"csv" | "pdf" | null>(null);

  /** Changes filters and goes back to the first page. */
  const setFilters = (changes: SearchParamChanges) => updateParams({ ...changes, page: null });

  // A new date range starts from the first page again.
  const rangeKey = `${range.from}|${range.to}`;
  const previousRangeKey = useRef(rangeKey);
  useEffect(() => {
    if (previousRangeKey.current === rangeKey) return;
    previousRangeKey.current = rangeKey;
    updateParams({ page: null });
  }, [rangeKey, updateParams]);

  const baseParams = useMemo(
    () => ({
      ...range,
      channel: filters.channel,
      direction: filters.direction,
      search: filters.q?.trim() || undefined,
      minAmount: filters.min,
      maxAmount: filters.max,
    }),
    [range, filters.channel, filters.direction, filters.q, filters.min, filters.max],
  );
  const listParams = { ...baseParams, status: filters.status };

  const transactionsQuery = useTransactions({
    ...listParams,
    page: filters.page,
    pageSize: filters.size,
  });
  const rows = transactionsQuery.data?.data ?? [];
  const total = transactionsQuery.data?.total ?? 0;

  // The open transaction: taken from the current page when it is there, fetched otherwise.
  const selectedOnPage = filters.tx ? rows.find((t) => t.id === filters.tx) : undefined;
  const selectedQuery = useTransaction(selectedOnPage ? undefined : filters.tx, range);
  const selected = selectedOnPage ?? selectedQuery.data;

  const statusCounts = useTransactionStatusCounts(baseParams);
  const countTotal = STATUS_LIST.reduce((sum, s) => sum + (statusCounts.counts[s.id] ?? 0), 0);
  const statusCards: FilterCardItem<TransactionStatus>[] = STATUS_LIST.map((s) => {
    const count = statusCounts.counts[s.id];
    return {
      id: s.id,
      label: s.label,
      value: count === undefined ? "—" : formatNumber(count),
      sub:
        count === undefined || countTotal === 0
          ? undefined
          : `${formatPercent(count / countTotal, 1)} of matches`,
      accentClassName: s.dotClassName,
    };
  });

  const hasFilters = Boolean(
    filters.status || filters.channel || filters.direction || filters.q || filters.min || filters.max,
  );

  async function handleExport(kind: "csv" | "pdf") {
    setIsExporting(kind);
    try {
      const result = await getTransactions({
        ...listParams,
        page: 1,
        pageSize: EXPORT_PAGE_SIZE,
      });
      if (kind === "csv") {
        downloadTransactionsCsv(result.data);
      } else {
        openTransactionsPrintView(result.data, range, result.total);
      }
    } finally {
      setIsExporting(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col items-start gap-3 @lg/card-header:flex-row @lg/card-header:items-center @lg/card-header:justify-between">
          <div>
            <CardTitle>Transaction ledger</CardTitle>
            <CardDescription>
              {filters.tab === "failures"
                ? "Failed transactions grouped by channel and counterparty"
                : transactionsQuery.isLoading
                  ? "Loading records…"
                  : `${formatNumber(total)} records match the current filters`}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
              disabled={isExporting !== null}
              onClick={() => handleExport("csv")}
            >
              <Download className="size-3.5" />
              CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
              disabled={isExporting !== null}
              onClick={() => handleExport("pdf")}
            >
              <FileText className="size-3.5" />
              PDF
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs
          value={filters.tab}
          onValueChange={(tab) => updateParams({ tab: tab === "failures" ? tab : null, tx: null })}
          className="gap-4"
        >
          <TabsList aria-label="Ledger views">
            <TabsTrigger value="all">All transactions</TabsTrigger>
            <TabsTrigger value="failures">Failures</TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <DebouncedInput
                aria-label="Search transactions"
                value={searchParams.get("q") ?? ""}
                onCommit={(q) => setFilters({ q })}
                placeholder="Search ID, reference, counterparty"
                className="pl-8"
              />
            </div>

            <Select
              items={CHANNEL_ITEMS}
              value={filters.channel ?? "all"}
              onValueChange={(value) => setFilters({ channel: value === "all" ? null : value })}
            >
              <SelectTrigger className="w-40" aria-label="Channel">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CHANNEL_ITEMS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              items={DIRECTION_ITEMS}
              value={filters.direction ?? "both"}
              onValueChange={(value) => setFilters({ direction: value === "both" ? null : value })}
            >
              <SelectTrigger className="w-28" aria-label="Direction">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(DIRECTION_ITEMS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <DebouncedInput
              aria-label="Minimum amount"
              value={searchParams.get("min") ?? ""}
              onCommit={(min) => setFilters({ min })}
              placeholder="Min"
              type="number"
              inputMode="decimal"
              className="w-24"
            />
            <DebouncedInput
              aria-label="Maximum amount"
              value={searchParams.get("max") ?? ""}
              onCommit={(max) => setFilters({ max })}
              placeholder="Max"
              type="number"
              inputMode="decimal"
              className="w-24"
            />

            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setFilters({
                    status: null,
                    channel: null,
                    direction: null,
                    q: null,
                    min: null,
                    max: null,
                  })
                }
              >
                <X />
                Clear filters
              </Button>
            )}
          </div>

          <TabsContent value="all" className="space-y-4">
            <FilterCards
              label="Filter by status"
              items={statusCards}
              active={filters.status ?? null}
              onChange={(status) => setFilters({ status })}
              isLoading={statusCounts.isLoading}
              loadingCount={STATUS_LIST.length}
            />

            <div
              className={cn(
                "transition-opacity",
                transactionsQuery.isFetching && !transactionsQuery.isLoading && "opacity-60",
              )}
            >
              <DataTable
                label="Transactions"
                columns={COLUMNS}
                rows={rows}
                rowKey={(t) => t.id}
                isLoading={transactionsQuery.isLoading}
                loadingRows={filters.size}
                empty="No transactions match the current filters."
                onRowClick={(t) => updateParams({ tx: t.id })}
                rowClassName={(t) => (t.id === filters.tx ? "bg-muted" : undefined)}
                paging={{
                  page: filters.page,
                  pageSize: filters.size,
                  total,
                  onPageChange: (page) => updateParams({ page: page === 1 ? null : page }),
                  onPageSizeChange: (size) =>
                    setFilters({ size: size === LEDGER_DEFAULT_PAGE_SIZE ? null : size }),
                }}
              />
            </div>
          </TabsContent>

          <TabsContent value="failures">
            <TransactionFailuresTable
              params={baseParams}
              onShowTransactions={(group) =>
                updateParams({
                  tab: null,
                  status: "failed",
                  channel: group.channel,
                  q: group.counterparty,
                  page: null,
                })
              }
            />
          </TabsContent>
        </Tabs>
      </CardContent>

      <TransactionDetailPanel
        transactionId={filters.tx}
        transaction={selected}
        isLoading={!selectedOnPage && selectedQuery.isLoading}
        onClose={() => updateParams({ tx: null })}
        onShowSimilar={(t) =>
          setFilters({
            status: t.status,
            channel: t.channel,
            direction: null,
            q: null,
            min: null,
            max: null,
            tx: null,
          })
        }
      />
    </Card>
  );
}
