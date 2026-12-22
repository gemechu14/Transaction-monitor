"use client";

import type { ReactNode } from "react";

import { DataTable } from "@/components/data-table/data-table";
import type { DataTableColumn } from "@/components/data-table/data-table-utils";
import { SlaBadge } from "@/components/shared/sla-badge";
import { Badge } from "@/components/ui/badge";
import {
  formatMinutes,
  INCIDENT_STATE_LABELS,
  INCIDENT_STATE_STYLES,
  INCIDENT_STATES,
  SEVERITIES,
  SEVERITY_STYLES,
  SOURCE_LABELS,
} from "@/config/incidents";
import { formatDateTime } from "@/lib/date";
import type { Incident, IncidentSeverity, IncidentState } from "@/types/incidents";

export function SeverityBadge({ severity }: { severity: IncidentSeverity }) {
  return (
    <Badge variant="secondary" className={SEVERITY_STYLES[severity]}>
      {severity}
    </Badge>
  );
}

export function IncidentStateBadge({ state }: { state: IncidentState }) {
  return (
    <Badge variant="secondary" className={INCIDENT_STATE_STYLES[state]}>
      {INCIDENT_STATE_LABELS[state]}
    </Badge>
  );
}

/** How long it lasted, or how long it has been going on. */
export function IncidentDuration({ i }: { i: Pick<Incident, "durationMinutes" | "runningMinutes"> }) {
  if (i.durationMinutes !== null) return <span className="tabular-nums">{formatMinutes(i.durationMinutes)}</span>;
  return (
    <span className="font-medium text-red-700 tabular-nums dark:text-status-failed">
      {formatMinutes(i.runningMinutes ?? 0)} so far
    </span>
  );
}

const COLUMNS: DataTableColumn<Incident>[] = [
  {
    key: "severity",
    header: "Severity",
    value: (i) => SEVERITIES.indexOf(i.severity),
    cell: (i) => <SeverityBadge severity={i.severity} />,
  },
  {
    key: "incident",
    header: "Incident",
    fixed: true,
    className: "max-w-96",
    value: (i) => i.title,
    cell: (i) => (
      <div className="min-w-56">
        <p className="truncate font-medium text-foreground">{i.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {i.id}
          {i.api && `, ${i.api.name}`}
          {i.partner && `, ${i.partner}`}
        </p>
      </div>
    ),
  },
  {
    key: "owner",
    header: "Owner",
    value: (i) => i.owner?.name,
    cell: (i) => i.owner?.name ?? <span className="text-muted-foreground">Nobody yet</span>,
  },
  { key: "opened", header: "Opened", value: (i) => i.openedAt, cell: (i) => formatDateTime(i.openedAt) },
  {
    key: "duration",
    header: "Duration",
    value: (i) => i.durationMinutes ?? i.runningMinutes,
    cell: (i) => <IncidentDuration i={i} />,
  },
  { key: "source", header: "Source", hidden: true, value: (i) => i.source, cell: (i) => SOURCE_LABELS[i.source] },
  {
    key: "state",
    header: "State",
    value: (i) => INCIDENT_STATES.indexOf(i.state),
    cell: (i) => (
      <span className="flex flex-col items-start gap-1">
        <IncidentStateBadge state={i.state} />
        <SlaBadge clock={i.ackSla} />
      </span>
    ),
  },
];

export function IncidentsTable({
  rows,
  isLoading,
  onOpen,
  empty,
}: {
  rows: Incident[];
  isLoading: boolean;
  onOpen: (i: Incident) => void;
  empty: ReactNode;
}) {
  return (
    <DataTable
      label="Incidents"
      columns={COLUMNS}
      rows={rows}
      rowKey={(i) => i.id}
      rowLabel={(i) => i.title}
      isLoading={isLoading}
      empty={empty}
      onRowClick={onOpen}
      rowClassName={(i) => (i.state === "CLOSED" ? "opacity-60" : undefined)}
      columnMenu
    />
  );
}
