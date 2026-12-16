"use client";

import Link from "next/link";
import { Settings } from "lucide-react";
import type { ReactNode } from "react";

import { AppKindBadge } from "@/components/integration/app-kind-badge";
import { DetailFields, DetailSection, DetailSheet } from "@/components/shared/detail-sheet";
import { Button } from "@/components/ui/button";
import { CHANNEL_TYPE_LABELS, channelType } from "@/config/channel-types";
import { formatOwnerSummary } from "@/lib/channel-owners";
import type { ConsumerApp } from "@/lib/consumer-apps";
import { formatDayLabel } from "@/lib/date";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import type { ChannelInfo } from "@/types/channels";

/** The side panel for one consumer app: its details and its totals for the period. */
export function ConsumerAppSheet({
  app,
  info,
  periodLabel,
  canEdit,
  onClose,
  children,
}: {
  app: ConsumerApp | undefined;
  info: ChannelInfo | undefined;
  periodLabel: string;
  canEdit: boolean;
  onClose: () => void;
  /** Extra sections, e.g. the APIs the app uses. */
  children?: ReactNode;
}) {
  const days = app?.daily.length ?? 0;
  return (
    <DetailSheet
      open={!!app}
      onOpenChange={(open) => !open && onClose()}
      title={app?.name ?? ""}
      badge={app && <AppKindBadge kind={app.kind} />}
      description={app?.description}
      footer={
        canEdit && (
          <Button variant="outline" nativeButton={false} render={<Link href="/settings" />}>
            <Settings data-icon="inline-start" />
            Edit in Settings
          </Button>
        )
      }
    >
      {app && (
        <>
          <DetailSection title="App">
            <DetailFields
              fields={[
                { label: "Business owner", value: app.businessOwner ?? "Not set" },
                { label: "Payment pattern", value: CHANNEL_TYPE_LABELS[channelType(info)] },
                { label: "Team contacts", value: formatOwnerSummary(info?.owners, 3), wide: true },
                { label: "WSO2 source", value: <code className="font-mono text-[13px]">{app.source}</code> },
              ]}
            />
          </DetailSection>

          <DetailSection title={periodLabel}>
            <DetailFields
              fields={[
                { label: "Transactions", value: formatNumber(app.count) },
                { label: "Average a day", value: formatNumber(Math.round(app.count / Math.max(days, 1))) },
                { label: "Value", value: formatCurrency(app.amount), wide: true },
                { label: "Share of all value", value: formatPercent(app.share, 1) },
                {
                  label: "Busiest day",
                  value: app.busiestDay
                    ? `${formatDayLabel(app.busiestDay.date)}, ${formatNumber(app.busiestDay.count)}`
                    : "None",
                },
              ]}
            />
          </DetailSection>

          {children}
        </>
      )}
    </DetailSheet>
  );
}
