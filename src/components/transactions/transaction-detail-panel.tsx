"use client";

import { Copy, ListFilter } from "lucide-react";
import { toast } from "sonner";

import { DetailFields, DetailSection, DetailSheet } from "@/components/shared/detail-sheet";
import { StatusBadge } from "@/components/shared/status-badge";
import { Timeline, type TimelineStep } from "@/components/shared/timeline";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CHANNELS } from "@/config/channels";
import { formatDateTimeUTC } from "@/lib/date";
import { formatCurrencyFull } from "@/lib/format";
import type { Transaction } from "@/types/api";

const DIRECTION_LABEL: Record<Transaction["direction"], string> = {
  in: "Incoming",
  out: "Outgoing",
};

/** "14:03:27.512 UTC" */
function formatTimeUTC(date: Date): string {
  const pad = (value: number, length = 2) => String(value).padStart(length, "0");
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}.${pad(date.getUTCMilliseconds(), 3)} UTC`;
}

/**
 * Steps worked out from the start time, latency and status. The ledger has no
 * per-step events yet; replace this when the backend records them.
 */
function buildTimeline(t: Transaction): TimelineStep[] {
  const channel = CHANNELS[t.channel]?.name ?? t.channel;
  const start = new Date(t.createdAt);
  const end = new Date(start.getTime() + t.latencyMs);
  const received: TimelineStep = {
    title: "Received",
    description: "The request reached the hub.",
    time: formatTimeUTC(start),
    state: "done",
  };
  const responded = {
    time: formatTimeUTC(end),
    timeNote: `+${t.latencyMs} ms`,
  };

  switch (t.status) {
    case "success":
      return [
        received,
        { title: `Completed by ${channel}`, description: "The channel confirmed it.", ...responded, state: "done" },
      ];
    case "failed":
      return [
        received,
        { title: `Rejected by ${channel}`, description: "The channel returned an error.", ...responded, state: "failed" },
      ];
    case "pending":
      return [
        received,
        { title: `Waiting for ${channel}`, description: "No final answer from the channel yet.", state: "waiting" },
      ];
    case "reversed":
      return [
        received,
        { title: `Completed by ${channel}`, ...responded, state: "done" },
        { title: "Reversed", description: "The amount was returned.", state: "done", time: "Time not recorded" },
      ];
  }
}

function CopyValue({ value, label }: { value: string; label: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Could not copy the ${label.toLowerCase()}`);
    }
  }

  return (
    <span className="inline-flex items-center gap-1">
      <span className="break-all">{value}</span>
      <Button variant="ghost" size="icon-xs" aria-label={`Copy ${label.toLowerCase()}`} onClick={copy}>
        <Copy />
      </Button>
    </span>
  );
}

export function TransactionDetailPanel({
  transactionId,
  transaction,
  isLoading,
  onClose,
  onShowSimilar,
}: {
  /** The open transaction's ID; the panel is closed when undefined. */
  transactionId: string | undefined;
  /** `null` when the ID was not found in the current date range. */
  transaction: Transaction | null | undefined;
  isLoading?: boolean;
  onClose: () => void;
  onShowSimilar: (t: Transaction) => void;
}) {
  const t = transaction;

  return (
    <DetailSheet
      open={Boolean(transactionId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={transactionId ?? "Transaction"}
      badge={t ? <StatusBadge status={t.status} /> : undefined}
      description={t ? formatDateTimeUTC(t.createdAt) + " UTC" : undefined}
      footer={
        t ? (
          <Button variant="outline" size="sm" onClick={() => onShowSimilar(t)}>
            <ListFilter />
            Show similar
          </Button>
        ) : undefined
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : !t ? (
        <p className="text-sm text-muted-foreground">
          This transaction isn&apos;t in the selected date range. Widen the range or search for it
          in the ledger.
        </p>
      ) : (
        <>
          <div>
            <p className="text-xs text-muted-foreground">Amount</p>
            <p className="text-2xl font-bold text-foreground tabular-nums">
              {formatCurrencyFull(t.amount, t.currency)}
            </p>
          </div>

          <DetailSection title="Details">
            <DetailFields
              fields={[
                { label: "Reference", value: <CopyValue value={t.reference} label="Reference" />, wide: true },
                { label: "Channel", value: CHANNELS[t.channel]?.name ?? t.channel },
                { label: "Direction", value: DIRECTION_LABEL[t.direction] },
                { label: "Counterparty", value: t.counterparty },
                { label: "Latency", value: `${t.latencyMs} ms` },
              ]}
            />
          </DetailSection>

          <DetailSection title="Timeline">
            <Timeline steps={buildTimeline(t)} />
            <p className="text-xs text-muted-foreground">
              Step times are worked out from the start time and latency.
            </p>
          </DetailSection>
        </>
      )}
    </DetailSheet>
  );
}
