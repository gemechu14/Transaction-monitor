"use client";

import type { DragEvent } from "react";
import { ArrowDown, CalendarDays, CheckCircle2, Circle, CircleAlert, ListChecks, MessageSquare, TriangleAlert } from "lucide-react";

import { MemberAvatar } from "@/components/team/team-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PRIORITY_LABELS, PRIORITY_STYLES, STATUS_LABELS, STATUS_STYLES } from "@/config/tasks";
import { formatDateLabel } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { Task, TaskPriority, TaskStatus } from "@/types/tasks";

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return (
    <Badge variant="secondary" className={STATUS_STYLES[status]}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <Badge variant="secondary" className={cn("gap-1.5", PRIORITY_STYLES[priority])}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {PRIORITY_LABELS[priority]}
    </Badge>
  );
}

/** A small icon for priority, as Planner shows it; Medium has none. */
export function PriorityIcon({ priority }: { priority: TaskPriority }) {
  const icon =
    priority === "CRITICAL" ? (
      <CircleAlert className="size-4 text-status-failed" />
    ) : priority === "HIGH" ? (
      <TriangleAlert className="size-4 text-status-pending" />
    ) : priority === "LOW" ? (
      <ArrowDown className="size-4 text-muted-foreground" />
    ) : null;
  if (!icon) return null;
  return (
    <Tooltip>
      <TooltipTrigger render={<span className="inline-flex" aria-label={`${PRIORITY_LABELS[priority]} priority`} />}>
        {icon}
      </TooltipTrigger>
      <TooltipContent>{PRIORITY_LABELS[priority]} priority</TooltipContent>
    </Tooltip>
  );
}

/** What the task is for, in one line: the API, request, directive or incident. */
export function taskContext(t: Task): string | null {
  return t.api?.name ?? t.request?.title ?? t.directive?.title ?? t.incident?.title ?? null;
}

export function TaskCard({
  task,
  onOpen,
  onToggleDone,
  draggable,
}: {
  task: Task;
  onOpen: () => void;
  /** Marks it done, or back to do. Left out when the user can't change the task. */
  onToggleDone?: () => void;
  draggable?: boolean;
}) {
  const done = task.status === "DONE";
  const context = taskContext(task);
  const showStatus = task.status !== "TODO" && task.status !== "DONE";

  function onDragStart(e: DragEvent) {
    e.dataTransfer.setData("text/task-id", task.id);
    e.dataTransfer.effectAllowed = "move";
  }

  return (
    <Card
      size="sm"
      draggable={draggable}
      onDragStart={draggable ? onDragStart : undefined}
      className={cn("gap-0 p-0 transition-shadow hover:shadow-md", draggable && "cursor-grab active:cursor-grabbing")}
    >
      <div className="flex gap-2.5 p-3 pb-2">
        {onToggleDone ? (
          <Button
            variant="ghost"
            size="icon-xs"
            className="mt-0.5 shrink-0 rounded-full text-muted-foreground hover:text-status-success"
            aria-label={done ? `Mark ${task.title} as not done` : `Mark ${task.title} as done`}
            onClick={onToggleDone}
          >
            {done ? <CheckCircle2 className="size-5 text-status-success" /> : <Circle className="size-5" />}
          </Button>
        ) : done ? (
          <CheckCircle2 aria-label="Done" className="mt-0.5 size-5 shrink-0 text-status-success" />
        ) : (
          <Circle aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground/60" />
        )}
        <Button
          variant="ghost"
          onClick={onOpen}
          className="h-auto min-w-0 flex-1 flex-col items-start gap-1 p-0 text-left font-normal whitespace-normal hover:bg-transparent"
        >
          <span className={cn("text-sm font-medium text-foreground", done && "text-muted-foreground line-through")}>
            {task.title}
          </span>
          {context && <span className="text-xs text-muted-foreground">{context}</span>}
          <span className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <PriorityIcon priority={task.priority} />
            {showStatus && <TaskStatusBadge status={task.status} />}
            {task.checklist.length > 0 && (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <ListChecks className="size-3.5" />
                {task.checklistDone}/{task.checklist.length}
              </span>
            )}
            {task.comments > 0 && (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <MessageSquare className="size-3.5" />
                {task.comments}
              </span>
            )}
          </span>
          {task.status === "BLOCKED" && task.blockReason && (
            <span className="mt-1 w-full rounded-md bg-status-failed/10 px-2 py-1.5 text-xs text-red-700 dark:text-status-failed">
              {task.blockReason}
            </span>
          )}
        </Button>
      </div>
      <div className="flex items-center gap-2 border-t border-border px-3 py-2">
        {task.dueDate ? (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded px-1 text-xs text-muted-foreground",
              task.overdue && "bg-status-failed/10 font-medium text-red-700 dark:text-status-failed",
              task.dueSoon && "font-medium text-amber-700 dark:text-status-pending",
            )}
          >
            <CalendarDays className="size-3.5" />
            {formatDateLabel(task.dueDate)}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">No due date</span>
        )}
        <span className="ml-auto flex -space-x-1.5">
          {task.people.slice(0, 3).map((p) => (
            <span key={p.id} title={p.name} className="rounded-full ring-2 ring-card">
              <MemberAvatar id={p.id} name={p.name} size="sm" />
            </span>
          ))}
          {task.people.length > 3 && (
            <span className="flex size-7 items-center justify-center rounded-full bg-muted text-[11px] ring-2 ring-card">
              +{task.people.length - 3}
            </span>
          )}
          {!task.people.length && <span className="text-xs text-muted-foreground">Nobody yet</span>}
        </span>
      </div>
    </Card>
  );
}
