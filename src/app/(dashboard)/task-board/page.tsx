"use client";

import { Suspense, useState } from "react";
import { FolderPlus, KanbanSquare, LayoutGrid, Lock, Plus, Search, TriangleAlert, User, Users } from "lucide-react";
import { toast } from "sonner";

import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { NewTaskDialog } from "@/components/tasks/new-task-dialog";
import { PeopleView } from "@/components/tasks/people-view";
import { buildColumns, TaskBoard } from "@/components/tasks/task-board";
import { TaskSheet } from "@/components/tasks/task-sheet";
import { TasksGrid } from "@/components/tasks/tasks-grid";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { GROUP_BY_LABELS, PRIORITY_LABELS, TASK_PRIORITIES, type GroupBy } from "@/config/tasks";
import { useCreateBucket, useMe, useSearchParamsState, useTasks, useUpdateTask } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { formatNumber } from "@/lib/format";
import type { NewTaskPayload, Task, TaskPriority, TaskUpdatePayload } from "@/types/tasks";

type View = "board" | "grid" | "people";
const VIEWS: { id: View; label: string; icon: typeof KanbanSquare }[] = [
  { id: "board", label: "Board", icon: KanbanSquare },
  { id: "grid", label: "Grid", icon: LayoutGrid },
  { id: "people", label: "People", icon: Users },
];
const ALL = "all";

const message = (err: unknown) => (err instanceof AuthApiError ? err.message : "Something went wrong. Please try again.");

function AddBucket() {
  const create = useCreateBucket();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        <FolderPlus data-icon="inline-start" />
        Add bucket
      </Button>
    );
  }
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        create.mutate(name.trim(), {
          onSuccess: () => {
            setName("");
            setOpen(false);
          },
          onError: (err) => toast.error(message(err)),
        });
      }}
    >
      <Input aria-label="Bucket name" placeholder="Bucket name" autoFocus value={name} onChange={(e) => setName(e.target.value)} className="w-44" />
      <Button type="submit" disabled={!name.trim() || create.isPending}>
        Add
      </Button>
      <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
        Cancel
      </Button>
    </form>
  );
}

function TaskBoardBody() {
  const [params, update] = useSearchParamsState();
  const board = useTasks({});
  const me = useMe();
  const myId = me.data?.user.userId;
  const moveTask = useUpdateTask();
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState<Partial<NewTaskPayload> | null>(null);

  const view = (VIEWS.find((v) => v.id === params.get("view"))?.id ?? "board") as View;
  const groupBy = ((Object.keys(GROUP_BY_LABELS) as GroupBy[]).find((g) => g === params.get("group")) ?? "bucket") as GroupBy;
  const priority = TASK_PRIORITIES.find((p) => p === params.get("priority")) ?? null;
  const late = params.get("late") === "1";
  const blocked = params.get("blocked") === "1";
  const mine = params.get("mine") === "1";

  const data = board.data;
  const text = search.trim().toLowerCase();
  const rows = (data?.rows ?? []).filter(
    (t) =>
      (!priority || t.priority === priority) &&
      (!late || t.overdue) &&
      (!blocked || t.status === "BLOCKED") &&
      (!mine || t.people.some((p) => p.id === myId)) &&
      (!text || [t.id, t.title, t.api?.name, t.request?.title, ...t.people.map((p) => p.name)].join(" ").toLowerCase().includes(text)),
  );

  const canChange = (t: Task) =>
    !!data?.canEdit && (data.canPlan || !t.people.length || t.people.some((p) => p.id === myId));

  function move(t: Task, change: TaskUpdatePayload) {
    moveTask.mutate({ id: t.id, payload: change }, { onError: (err) => toast.error(message(err)) });
  }

  const toggle = (key: string, on: boolean) => update({ [key]: on ? null : "1" });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-base font-bold text-foreground sm:text-lg">Task board</h1>
          <p className="mt-1 text-sm text-muted-foreground">Who is doing what, what is blocked and what is due.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {data?.canPlan && view === "board" && groupBy === "bucket" && <AddBucket />}
          {data?.canEdit && (
            <Button onClick={() => setAdding({})}>
              <Plus data-icon="inline-start" />
              New task
            </Button>
          )}
        </div>
      </div>

      {board.error && (
        <QueryErrorAlert title="The board couldn't load" error={board.error} isRetrying={board.isFetching} onRetry={() => void board.refetch()} />
      )}

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2">
          <ToggleGroup
            variant="outline"
            aria-label="View"
            value={[view]}
            onValueChange={(v) => v[0] && update({ view: v[0] === "board" ? null : v[0] })}
          >
            {VIEWS.map((v) => (
              <ToggleGroupItem key={v.id} value={v.id} className="aria-pressed:bg-primary-soft aria-pressed:text-primary-strong">
                <v.icon />
                {v.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search tasks" placeholder="Search tasks" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          <Select value={priority ?? ALL} onValueChange={(v) => update({ priority: v === ALL ? null : String(v) })}>
            <SelectTrigger aria-label="Priority" className="w-40">
              <SelectValue>{(v: string) => (v === ALL ? "All priorities" : PRIORITY_LABELS[v as TaskPriority])}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All priorities</SelectItem>
              {TASK_PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant={late ? "secondary" : "ghost"} aria-pressed={late} onClick={() => toggle("late", late)}>
            <TriangleAlert data-icon="inline-start" />
            Late
          </Button>
          <Button variant={blocked ? "secondary" : "ghost"} aria-pressed={blocked} onClick={() => toggle("blocked", blocked)}>
            <Lock data-icon="inline-start" />
            Blocked
          </Button>
          <Button variant={mine ? "secondary" : "ghost"} aria-pressed={mine} onClick={() => toggle("mine", mine)}>
            <User data-icon="inline-start" />
            Mine
          </Button>

          <div className="flex items-center gap-2 sm:ml-auto">
            {view === "board" && (
              <>
                <span className="text-sm text-muted-foreground">Group by</span>
                <Select value={groupBy} onValueChange={(v) => update({ group: v === "bucket" ? null : String(v) })}>
                  <SelectTrigger aria-label="Group by" className="w-36">
                    <SelectValue>{(v: GroupBy) => GROUP_BY_LABELS[v]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(GROUP_BY_LABELS) as GroupBy[]).map((g) => (
                      <SelectItem key={g} value={g}>
                        {GROUP_BY_LABELS[g]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </>
            )}
            <span className="text-sm text-muted-foreground tabular-nums">{formatNumber(rows.length)} tasks</span>
          </div>
        </CardContent>
      </Card>

      {view === "board" && (
        <TaskBoard
          columns={data ? buildColumns(data, rows, groupBy) : []}
          isLoading={board.isPending}
          canPlan={!!data?.canPlan}
          canAdd={!!data?.canEdit}
          canChange={canChange}
          onOpen={(t) => update({ open: t.id })}
          onAdd={(defaults) => setAdding(defaults)}
          onMove={move}
          onToggleDone={(t) => move(t, { status: t.status === "DONE" ? "TODO" : "DONE" })}
        />
      )}
      {view === "grid" && (
        <Card>
          <CardContent>
            <TasksGrid
              rows={rows}
              isLoading={board.isPending}
              onOpen={(t) => update({ open: t.id })}
              empty={<span className="block py-6 text-sm text-muted-foreground">No tasks match.</span>}
            />
          </CardContent>
        </Card>
      )}
      {view === "people" && data && <PeopleView members={data.members} tasks={rows} onOpen={(t) => update({ open: t.id })} />}

      <TaskSheet
        id={params.get("open")}
        myId={myId}
        buckets={data?.buckets ?? []}
        canComment={!!data?.canEdit}
        onClose={() => update({ open: null })}
      />

      {adding && data && (
        <NewTaskDialog
          board={data}
          defaults={adding}
          myId={myId}
          onClose={() => setAdding(null)}
          onCreated={(id) => {
            setAdding(null);
            update({ open: id });
          }}
        />
      )}
    </div>
  );
}

export default function TaskBoardPage() {
  return (
    <Suspense>
      <TaskBoardBody />
    </Suspense>
  );
}
