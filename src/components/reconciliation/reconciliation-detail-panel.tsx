"use client";

import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";

import { DetailFields, DetailSection, DetailSheet } from "@/components/shared/detail-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CHANNELS, type ChannelId } from "@/config/channels";
import { formatCurrencyFull, formatNumber, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ReconciliationSummary } from "@/types/api";

/** Hub minus the other side, in full, in words: "short", "over" or "Matched". */
function GapValue({ hub, other }: { hub: number; other: number }) {
  const gap = Math.round((hub - other) * 100) / 100;
  if (gap === 0) return <span className="text-muted-foreground">Matched</span>;
  return (
    <span className={gap > 0 ? "text-status-failed" : "text-status-pending"}>
      {formatCurrencyFull(Math.abs(gap))} {gap > 0 ? "short" : "over"}
    </span>
  );
}

function SignedAmount({ value }: { value: number }) {
  return (
    <span className={cn(value < 0 && "text-status-failed")}>
      {value < 0 ? "-" : ""}
      {formatCurrencyFull(Math.abs(value))}
    </span>
  );
}

export function ReconciliationDetailPanel({
  channelId,
  row,
  isLoading,
  onClose,
}: {
  /** The open channel; the panel is closed when undefined. */
  channelId: ChannelId | undefined;
  /** `undefined` while loading or when the channel has no figures for the period. */
  row: ReconciliationSummary | undefined;
  isLoading?: boolean;
  onClose: () => void;
}) {
  const name = channelId ? (CHANNELS[channelId]?.name ?? channelId) : "Channel";
  const transactionsHref = (status: "pending" | "reversed") =>
    `/transactions?channel=${channelId}&status=${status}`;

  return (
    <DetailSheet
      open={Boolean(channelId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={name}
      description="Reconciliation for the selected period"
      badge={
        row ? (
          row.state === "review" ? (
            <Badge variant="warning">Review</Badge>
          ) : (
            <Badge variant="success">Reconciled</Badge>
          )
        ) : undefined
      }
      footer={
        row ? (
          <>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={transactionsHref("pending")} />}
            >
              <ArrowLeftRight />
              Pending transactions
            </Button>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={transactionsHref("reversed")} />}
            >
              <ArrowLeftRight />
              Reversed transactions
            </Button>
          </>
        ) : undefined
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : !row ? (
        <p className="text-sm text-muted-foreground">
          No reconciliation figures for this channel in the selected period.
        </p>
      ) : (
        <>
          <DetailSection title="Figures">
            <DetailFields
              fields={[
                { label: "Inflow", value: formatCurrencyFull(row.inflow) },
                { label: "Outflow", value: formatCurrencyFull(row.outflow) },
                { label: "Net position", value: <SignedAmount value={row.netPosition} /> },
                { label: "Match rate", value: formatPercent(row.matchRate, 2) },
              ]}
            />
          </DetailSection>

          {row.sources && (
            <DetailSection title="Three-way">
              <DetailFields
                fields={[
                  { label: "Hub (WSO2)", value: formatCurrencyFull(row.sources.hub), wide: true },
                  { label: "Channel reported", value: formatCurrencyFull(row.sources.channel) },
                  {
                    label: "Gap: hub vs channel",
                    value: <GapValue hub={row.sources.hub} other={row.sources.channel} />,
                  },
                  { label: "Core banking", value: formatCurrencyFull(row.sources.core) },
                  {
                    label: "Gap: hub vs core",
                    value: <GapValue hub={row.sources.hub} other={row.sources.core} />,
                  },
                ]}
              />
            </DetailSection>
          )}

          <DetailSection title="Exceptions">
            <DetailFields
              fields={[
                { label: "Pending", value: formatNumber(row.pendingCount) },
                { label: "Reversed", value: formatNumber(row.reversedCount) },
              ]}
            />
          </DetailSection>
        </>
      )}
    </DetailSheet>
  );
}
