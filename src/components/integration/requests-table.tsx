"use client";

import { ClipboardList } from "lucide-react";
import type { ReactNode } from "react";

import { DataTable } from "@/components/data-table/data-table";
import type { DataTableColumn } from "@/components/data-table/data-table-utils";
import { OverdueBadge, RequestFrom, RequestStageBadge, ScoreBar } from "@/components/integration/request-badges";
import { SlaBadge } from "@/components/shared/sla-badge";
import { REQUEST_STAGES, REQUEST_TYPE_LABELS } from "@/config/request-stages";
import { formatDateLabel } from "@/lib/date";
import { sourceLabel } from "@/lib/source-label";
import type { IntegrationRequest } from "@/types/integration";

const COLUMNS: DataTableColumn<IntegrationRequest>[] = [
  {
    key: "queue",
    header: "Queue",
    value: (r) => r.queuePosition,
    className: "w-16",
    cell: (r) =>
      r.queuePosition ? (
        <span className="text-lg font-bold text-primary tabular-nums">{r.queuePosition}</span>
      ) : (
        <span className="text-muted-foreground">–</span>
      ),
  },
  {
    key: "request",
    header: "Request",
    fixed: true,
    className: "max-w-80",
    value: (r) => r.title,
    cell: (r) => (
      <div className="min-w-48">
        <p className="truncate font-medium text-foreground">{r.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {r.id}, {REQUEST_TYPE_LABELS[r.type]}
          {r.source && `, ${sourceLabel(r.source)}`}
        </p>
      </div>
    ),
  },
  {
    key: "from",
    header: "From",
    value: (r) => r.requesterOrg ?? r.requester.name,
    cell: (r) => <RequestFrom request={r} />,
  },
  {
    key: "from",
    header: "From",
    className: "max-w-48",
    value: (r) => r.requester.name,
    cell: (r) => (
      <div className="min-w-0">
        <p className="truncate">{r.requester.name}</p>
        {r.requester.name !== r.requester.email && (
          <p className="truncate text-xs text-muted-foreground">{r.requester.email}</p>
        )}
      </div>
    ),
  },
  { key: "priority", header: "Priority", value: (r) => r.score, cell: (r) => <ScoreBar score={r.score} /> },
  {
    key: "owner",
    header: "Owner",
    className: "whitespace-nowrap",
    value: (r) => r.owner?.name,
    cell: (r) => r.owner?.name ?? <span className="text-muted-foreground">Not yet</span>,
  },
  {
    key: "target",
    header: "Target",
    className: "whitespace-nowrap",
    value: (r) => r.targetDate ?? r.neededBy,
    cell: (r) =>
      r.targetDate ? (
        formatDateLabel(r.targetDate)
      ) : (
        <span className="text-muted-foreground" title="Needed by">
          Needed {formatDateLabel(r.neededBy)}
        </span>
      ),
  },
  {
    key: "waiting",
    header: "Waiting on",
    className: "whitespace-nowrap",
    value: (r) => r.step,
    cell: (r) =>
      r.step ? (
        <span className="flex flex-col items-start gap-1">
          {r.step}
          <SlaBadge clock={r.sla} />
          {r.overdue && <OverdueBadge />}
        </span>
      ) : (
        <span className="text-muted-foreground">–</span>
      ),
  },
  {
    key: "stage",
    header: "Stage",
    value: (r) => REQUEST_STAGES.indexOf(r.stage),
    cell: (r) => <RequestStageBadge stage={r.stage} />,
  },
];

/** The request queue, open requests in queue order first. */
export function RequestsTable({
  rows,
  isLoading,
  selectedId,
  onOpen,
  empty,
  toolbar,
}: {
  rows: IntegrationRequest[];
  isLoading: boolean;
  selectedId?: string | null;
  onOpen?: (request: IntegrationRequest) => void;
  empty: ReactNode;
  toolbar?: ReactNode;
}) {
  return (
    <DataTable
      label="Requests"
      columns={COLUMNS}
      rows={rows}
      rowKey={(r) => r.id}
      rowLabel={(r) => `${r.id} ${r.title}`}
      isLoading={isLoading}
      empty={empty}
      columnMenu
      selectable
      toolbar={toolbar}
      pageSize={20}
      onRowClick={onOpen}
      rowClassName={(r) => (r.id === selectedId ? "bg-muted" : undefined)}
      rowActions={onOpen ? [{ label: "Open", icon: ClipboardList, onSelect: onOpen }] : undefined}
    />
  );
}
