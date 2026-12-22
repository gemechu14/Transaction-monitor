"use client";

import type { ReactNode } from "react";

import { DataTable } from "@/components/data-table/data-table";
import type { DataTableColumn } from "@/components/data-table/data-table-utils";
import { OverdueBadge } from "@/components/integration/request-badges";
import { PriorityBadge, TaskStatusBadge, taskContext } from "@/components/tasks/task-card";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/config/tasks";
import { formatDateLabel } from "@/lib/date";
import type { Task } from "@/types/tasks";

const COLUMNS: DataTableColumn<Task>[] = [
  {
    key: "task",
    header: "Task",
    fixed: true,
    className: "max-w-96",
    value: (t) => t.title,
    cell: (t) => (
      <div className="min-w-56">
        <p className="truncate font-medium text-foreground">{t.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {t.id}
          {taskContext(t) && `, ${taskContext(t)}`}
        </p>
      </div>
    ),
  },
  { key: "bucket", header: "Bucket", value: (t) => t.bucket?.name, cell: (t) => t.bucket?.name ?? "–" },
  {
    key: "status",
    header: "Progress",
    value: (t) => TASK_STATUSES.indexOf(t.status),
    cell: (t) => <TaskStatusBadge status={t.status} />,
  },
  {
    key: "priority",
    header: "Priority",
    value: (t) => TASK_PRIORITIES.indexOf(t.priority),
    cell: (t) => <PriorityBadge priority={t.priority} />,
  },
  {
    key: "people",
    header: "Assigned to",
    value: (t) => t.people[0]?.name,
    cell: (t) => (t.people.length ? t.people.map((p) => p.name).join(", ") : <span className="text-muted-foreground">Nobody yet</span>),
  },
  {
    key: "due",
    header: "Due",
    value: (t) => t.dueDate,
    cell: (t) =>
      t.dueDate ? (
        <span className="flex flex-col items-start gap-1">
          {formatDateLabel(t.dueDate)}
          {t.overdue && <OverdueBadge />}
        </span>
      ) : (
        "–"
      ),
  },
  { key: "estimate", header: "Hours", align: "right", value: (t) => t.estimateHours, cell: (t) => t.estimateHours },
  {
    key: "checklist",
    header: "Checklist",
    align: "right",
    hidden: true,
    value: (t) => t.checklist.length,
    cell: (t) => (t.checklist.length ? `${t.checklistDone}/${t.checklist.length}` : "–"),
  },
];

export function TasksGrid({
  rows,
  isLoading,
  onOpen,
  empty,
}: {
  rows: Task[];
  isLoading: boolean;
  onOpen: (t: Task) => void;
  empty: ReactNode;
}) {
  return (
    <DataTable
      label="Tasks"
      columns={COLUMNS}
      rows={rows}
      rowKey={(t) => t.id}
      rowLabel={(t) => t.title}
      isLoading={isLoading}
      empty={empty}
      onRowClick={onOpen}
      rowClassName={(t) => (t.status === "DONE" ? "opacity-60" : undefined)}
      columnMenu
    />
  );
}
