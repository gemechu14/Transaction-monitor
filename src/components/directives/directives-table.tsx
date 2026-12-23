"use client";

import type { ReactNode } from "react";

import { DataTable } from "@/components/data-table/data-table";
import type { DataTableColumn } from "@/components/data-table/data-table-utils";
import { OverdueBadge } from "@/components/integration/request-badges";
import { PriorityBadge } from "@/components/tasks/task-card";
import { Badge } from "@/components/ui/badge";
import { DIRECTIVE_STATE_LABELS, DIRECTIVE_STATE_STYLES, DIRECTIVE_STATES } from "@/config/directives";
import { TASK_PRIORITIES } from "@/config/tasks";
import { addisDay, formatDateLabel } from "@/lib/date";
import type { Directive, DirectiveState } from "@/types/directives";

export function DirectiveStateBadge({ state }: { state: DirectiveState }) {
  return (
    <Badge variant="secondary" className={DIRECTIVE_STATE_STYLES[state]}>
      {DIRECTIVE_STATE_LABELS[state]}
    </Badge>
  );
}

/** Tasks done out of all tasks, as a bar with the count. */
export function DirectiveProgress({ d }: { d: Pick<Directive, "taskCount" | "doneCount"> }) {
  if (!d.taskCount) return <span className="text-muted-foreground">No tasks yet</span>;
  return (
    <span className="flex min-w-28 items-center gap-2">
      <span aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
        <span className="block h-full rounded-full bg-primary" style={{ width: `${(d.doneCount / d.taskCount) * 100}%` }} />
      </span>
      <span className="text-xs text-muted-foreground tabular-nums">
        {d.doneCount}/{d.taskCount} done
      </span>
    </span>
  );
}

const COLUMNS: DataTableColumn<Directive>[] = [
  {
    key: "directive",
    header: "Directive",
    fixed: true,
    className: "max-w-96",
    value: (d) => d.title,
    cell: (d) => (
      <div className="min-w-56">
        <p className="truncate font-medium text-foreground">{d.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {d.id}, from {d.issuedBy.name}
        </p>
      </div>
    ),
  },
  {
    key: "state",
    header: "State",
    value: (d) => DIRECTIVE_STATES.indexOf(d.state),
    cell: (d) => <DirectiveStateBadge state={d.state} />,
  },
  {
    key: "priority",
    header: "Priority",
    value: (d) => TASK_PRIORITIES.indexOf(d.priority),
    cell: (d) => <PriorityBadge priority={d.priority} />,
  },
  { key: "progress", header: "Tasks", value: (d) => (d.taskCount ? d.doneCount / d.taskCount : -1), cell: (d) => <DirectiveProgress d={d} /> },
  {
    key: "due",
    header: "Needed by",
    value: (d) => d.dueDate,
    cell: (d) => (
      <span className="flex flex-col items-start gap-1">
        {formatDateLabel(d.dueDate)}
        {d.overdue && <OverdueBadge />}
      </span>
    ),
  },
  { key: "sent", header: "Sent", hidden: true, value: (d) => d.createdAt, cell: (d) => formatDateLabel(addisDay(d.createdAt)) },
];

export function DirectivesTable({
  rows,
  isLoading,
  onOpen,
  empty,
}: {
  rows: Directive[];
  isLoading: boolean;
  onOpen: (d: Directive) => void;
  empty: ReactNode;
}) {
  return (
    <DataTable
      label="Directives"
      columns={COLUMNS}
      rows={rows}
      rowKey={(d) => d.id}
      rowLabel={(d) => d.title}
      isLoading={isLoading}
      empty={empty}
      onRowClick={onOpen}
      rowClassName={(d) => (d.state === "DONE" || d.state === "CANCELLED" ? "opacity-60" : undefined)}
      columnMenu
    />
  );
}
