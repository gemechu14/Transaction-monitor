"use client";

import { useState, type DragEvent } from "react";
import { MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { TaskCard } from "@/components/tasks/task-card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PRIORITY_LABELS, STATUS_LABELS, TASK_PRIORITIES, TASK_STATUSES, type GroupBy } from "@/config/tasks";
import { useDeleteBucket, useRenameBucket } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { cn } from "@/lib/utils";
import type { NewTaskPayload, Task, TaskListResponse, TaskUpdatePayload } from "@/types/tasks";

const NONE = "none";

export interface Column {
  id: string;
  name: string;
  tasks: Task[];
  /** What a task dropped here, or added here, gets. null: nothing can be dropped here. */
  moveTo: TaskUpdatePayload | null;
  /** Prefills a new task added in this column. */
  defaults: Partial<NewTaskPayload>;
  bucketId?: string;
}

/** The board's columns for a grouping. Done tasks sink to the bottom of each column. */
export function buildColumns(data: TaskListResponse, rows: Task[], groupBy: GroupBy): Column[] {
  const sorted = [...rows].sort((a, b) => Number(a.status === "DONE") - Number(b.status === "DONE") || a.position - b.position);
  switch (groupBy) {
    case "status":
      return TASK_STATUSES.map((s) => ({
        id: s,
        name: STATUS_LABELS[s],
        tasks: sorted.filter((t) => t.status === s),
        // Blocking needs a reason, so it is done from the task itself.
        moveTo: s === "BLOCKED" ? null : { status: s },
        defaults: { status: s },
      }));
    case "priority":
      return TASK_PRIORITIES.map((p) => ({
        id: p,
        name: PRIORITY_LABELS[p],
        tasks: sorted.filter((t) => t.priority === p),
        moveTo: { priority: p },
        defaults: { priority: p },
      }));
    case "person":
      return [
        { id: NONE, name: "Nobody yet", tasks: sorted.filter((t) => !t.people.length), moveTo: null, defaults: {} },
        ...data.members.map((m) => ({
          id: m.id,
          name: m.name,
          tasks: sorted.filter((t) => t.people.some((p) => p.id === m.id)),
          moveTo: null,
          defaults: { memberIds: [m.id] },
        })),
      ];
    default:
      return [
        { id: NONE, name: "To do", tasks: sorted.filter((t) => !t.bucket), moveTo: { bucketId: null }, defaults: {} },
        ...data.buckets.map((b) => ({
          id: b.id,
          name: b.name,
          tasks: sorted.filter((t) => t.bucket?.id === b.id),
          moveTo: { bucketId: b.id },
          defaults: { bucketId: b.id },
          bucketId: b.id,
        })),
      ];
  }
}

function BucketMenu({ id, name }: { id: string; name: string }) {
  const rename = useRenameBucket();
  const remove = useDeleteBucket();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const fail = (err: unknown) => toast.error(err instanceof AuthApiError ? err.message : "Something went wrong");

  if (editing) {
    return (
      <form
        className="flex flex-1 gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          rename.mutate({ id, name: value.trim() }, { onSuccess: () => setEditing(false), onError: fail });
        }}
      >
        <Input aria-label="Bucket name" value={value} autoFocus onChange={(e) => setValue(e.target.value)} className="h-7" />
        <Button size="sm" type="submit" disabled={rename.isPending || !value.trim()}>
          Save
        </Button>
      </form>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${name} options`} />}>
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setEditing(true)}>
          <Pencil />
          Rename
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onClick={() => remove.mutate(id, { onSuccess: () => toast.success(`Removed ${name}`), onError: fail })}
        >
          <Trash2 />
          Remove
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TaskBoard({
  columns,
  isLoading,
  canPlan,
  canAdd,
  canChange,
  onOpen,
  onAdd,
  onMove,
  onToggleDone,
}: {
  columns: Column[];
  isLoading: boolean;
  canPlan: boolean;
  canAdd: boolean;
  /** Whether the signed-in user may change this task's progress. */
  canChange: (t: Task) => boolean;
  onOpen: (t: Task) => void;
  onAdd: (defaults: Partial<NewTaskPayload>) => void;
  onMove: (t: Task, change: TaskUpdatePayload) => void;
  onToggleDone: (t: Task) => void;
}) {
  const [over, setOver] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="w-72 shrink-0 space-y-3">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        ))}
      </div>
    );
  }

  // Planning moves (bucket, priority) are the manager's; progress moves are open to whoever works the task.
  const mayDrop = (column: Column, task: Task) =>
    !!column.moveTo && ("status" in column.moveTo ? canChange(task) : canPlan);

  function drop(e: DragEvent, column: Column) {
    e.preventDefault();
    setOver(null);
    const id = e.dataTransfer.getData("text/task-id");
    const task = columns.flatMap((c) => c.tasks).find((t) => t.id === id);
    if (!task || !column.moveTo || column.tasks.includes(task)) return;
    if (!mayDrop(column, task)) {
      toast.error("You can't move this task there");
      return;
    }
    onMove(task, column.moveTo);
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-2" role="list" aria-label="Task board">
      {columns.map((column) => (
        <section
          key={column.id}
          role="listitem"
          aria-label={`${column.name}, ${column.tasks.length} tasks`}
          onDragOver={(e) => {
            if (!column.moveTo) return;
            e.preventDefault();
            setOver(column.id);
          }}
          onDragLeave={() => setOver((o) => (o === column.id ? null : o))}
          onDrop={(e) => drop(e, column)}
          className={cn(
            "flex w-72 shrink-0 flex-col gap-3 rounded-2xl bg-muted/40 p-3 transition-colors",
            over === column.id && "bg-primary-soft ring-2 ring-primary/40",
          )}
        >
          <header className="flex min-h-8 items-center gap-2 px-1">
            <h3 className="truncate text-sm font-semibold text-foreground">{column.name}</h3>
            <span className="text-sm text-muted-foreground tabular-nums">({column.tasks.length})</span>
            <span className="ml-auto">
              {canPlan && column.bucketId && <BucketMenu id={column.bucketId} name={column.name} />}
            </span>
          </header>
          {canAdd && (
            <Button variant="ghost" className="justify-start text-muted-foreground" onClick={() => onAdd(column.defaults)}>
              <Plus data-icon="inline-start" />
              Add task
            </Button>
          )}
          {column.tasks.map((t) => (
            <TaskCard
              key={t.id}
              task={t}
              onOpen={() => onOpen(t)}
              onToggleDone={canChange(t) ? () => onToggleDone(t) : undefined}
              draggable={columns.some((c) => c !== column && mayDrop(c, t))}
            />
          ))}
          {!column.tasks.length && (
            <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
              {column.moveTo ? "Drop tasks here" : "Nothing here"}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
