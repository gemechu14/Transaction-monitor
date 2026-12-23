"use client";

import { useMemo } from "react";
import { ArrowLeftRight } from "lucide-react";

import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { CHANNELS, type ChannelId } from "@/config/channels";
import { formatDateTimeUTC } from "@/lib/date";
import { formatCurrencyFull, formatNumber, formatPercent } from "@/lib/format";
import { useTransactions } from "@/hooks";
import type { Transaction, TransactionListParams } from "@/types/api";

/** Enough to cover the whole range on sample data; the note below says when it doesn't. */
const FAILURE_SAMPLE_SIZE = 2000;

export interface FailureGroup {
  key: string;
  channel: ChannelId;
  counterparty: string;
  count: number;
  amount: number;
  currency: string;
  /** Failed share of all this channel's transactions in the sample. */
  share: number;
  /** ISO timestamp of the latest failure. */
  lastSeen: string;
}

/** Groups failed transactions by channel and counterparty. */
function groupFailures(transactions: Transaction[]): FailureGroup[] {
  const channelTotals = new Map<ChannelId, number>();
  const groups = new Map<string, Omit<FailureGroup, "share">>();

  for (const t of transactions) {
    channelTotals.set(t.channel, (channelTotals.get(t.channel) ?? 0) + 1);
    if (t.status !== "failed") continue;

    const key = `${t.channel}|${t.counterparty}|${t.currency}`;
    const group = groups.get(key);
    if (group) {
      group.count += 1;
      group.amount += t.amount;
      if (t.createdAt > group.lastSeen) group.lastSeen = t.createdAt;
    } else {
      groups.set(key, {
        key,
        channel: t.channel,
        counterparty: t.counterparty,
        count: 1,
        amount: t.amount,
        currency: t.currency,
        lastSeen: t.createdAt,
      });
    }
  }

  return [...groups.values()].map((group) => ({
    ...group,
    share: group.count / (channelTotals.get(group.channel) ?? group.count),
  }));
}

const COLUMNS: DataTableColumn<FailureGroup>[] = [
  {
    key: "channel",
    header: "Channel",
    value: (g) => CHANNELS[g.channel]?.name ?? g.channel,
    cell: (g) => (
      <span className="font-medium text-foreground">{CHANNELS[g.channel]?.name ?? g.channel}</span>
    ),
  },
  { key: "counterparty", header: "Counterparty", value: (g) => g.counterparty, cell: (g) => g.counterparty },
  {
    key: "count",
    header: "Failed",
    align: "right",
    className: "font-medium text-foreground",
    value: (g) => g.count,
    cell: (g) => formatNumber(g.count),
  },
  {
    key: "amount",
    header: "Failed amount",
    align: "right",
    value: (g) => g.amount,
    cell: (g) => formatCurrencyFull(g.amount, g.currency),
  },
  {
    key: "share",
    header: "Share of channel",
    align: "right",
    className: "text-muted-foreground",
    value: (g) => g.share,
    cell: (g) => formatPercent(g.share, 1),
  },
  {
    key: "lastSeen",
    header: "Last seen (UTC)",
    className: "whitespace-nowrap text-muted-foreground",
    value: (g) => g.lastSeen,
    cell: (g) => formatDateTimeUTC(g.lastSeen),
  },
];

/**
 * Failed transactions grouped by channel and counterparty. The data has no error
 * codes yet; add an "Error" column when the backend provides them.
 */
export function TransactionFailuresTable({
  params,
  onShowTransactions,
}: {
  /** The ledger filters, without status. */
  params: TransactionListParams;
  onShowTransactions: (group: FailureGroup) => void;
}) {
  const query = useTransactions({ ...params, status: undefined, page: 1, pageSize: FAILURE_SAMPLE_SIZE });
  const transactions = query.data?.data;
  const total = query.data?.total ?? 0;
  const groups = useMemo(() => groupFailures(transactions ?? []), [transactions]);

  return (
    <div className="space-y-2">
      <DataTable
        label="Failures by channel and counterparty"
        columns={COLUMNS}
        rows={groups}
        rowKey={(g) => g.key}
        rowLabel={(g) => `${CHANNELS[g.channel]?.name ?? g.channel}, ${g.counterparty}`}
        isLoading={query.isLoading}
        defaultSort={{ key: "count", direction: "desc" }}
        empty="No failed transactions match the current filters."
        onRowClick={onShowTransactions}
        rowActions={[
          { label: "Show transactions", icon: ArrowLeftRight, onSelect: onShowTransactions },
        ]}
      />
      {total > FAILURE_SAMPLE_SIZE && (
        <p className="text-xs text-muted-foreground">
          Based on the latest {formatNumber(FAILURE_SAMPLE_SIZE)} of {formatNumber(total)}{" "}
          transactions. Narrow the filters for exact figures.
        </p>
      )}
    </div>
  );
}
