"use client";

import { useState } from "react";
import { Hand, Loader2, Plus, Trash2, Users, X } from "lucide-react";
import { toast } from "sonner";

import { ActivityList, NoteThread } from "@/components/shared/note-thread";
import { DetailFields, DetailSection, DetailSheet } from "@/components/shared/detail-sheet";
import { AssignSuggestions } from "@/components/tasks/assign-suggestions";
import { PriorityBadge, TaskStatusBadge } from "@/components/tasks/task-card";
import { MemberAvatar } from "@/components/team/team-badges";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { PRIORITY_LABELS, STATUS_LABELS, TASK_PRIORITIES, TASK_STATUSES } from "@/config/tasks";
import { useAddTaskComment, useAssignTask, useDeleteTask, useTask, useUpdateTask } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { formatDateLabel, formatDateTime } from "@/lib/date";
import { blockReasonSchema, changeReasonSchema } from "@/lib/validation/tasks";
import type { ChecklistItem, TaskDetailResponse, TaskStatus, TaskUpdatePayload } from "@/types/tasks";

const NO_BUCKET = "none";
const message = (err: unknown) => (err instanceof AuthApiError ? err.message : "Something went wrong. Please try again.");

/** Progress, with a reason asked for before blocking. */
function ProgressControl({ detail, save }: { detail: TaskDetailResponse; save: (p: TaskUpdatePayload) => Promise<boolean> }) {
  const { task } = detail;
  const [blocking, setBlocking] = useState(false);
  const [reason, setReason] = useState(task.blockReason ?? "");
  const [error, setError] = useState<string | null>(null);

  async function choose(status: TaskStatus) {
    if (status === task.status) return;
    if (status === "BLOCKED") {
      setBlocking(true);
      return;
    }
    setBlocking(false);
    await save({ status });
  }

  async function block() {
    const check = blockReasonSchema.safeParse(reason);
    if (!check.success) {
      setError(check.error.issues[0].message);
      return;
    }
    if (await save({ status: "BLOCKED", blockReason: check.data })) setBlocking(false);
  }

  return (
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">Progress</Label>
      <Select value={task.status} onValueChange={(v) => void choose(v as TaskStatus)} disabled={!detail.canEdit}>
        <SelectTrigger className="w-full sm:w-56">
          <SelectValue>{(v: TaskStatus) => STATUS_LABELS[v]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {TASK_STATUSES.map((s) => (
            <SelectItem key={s} value={s}>
              {STATUS_LABELS[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {blocking && (
        <div className="space-y-2 rounded-lg border border-status-failed/30 bg-status-failed/5 p-3">
          <Label htmlFor="block-reason" className="text-xs">
            What is blocking it?
          </Label>
          <Input
            id="block-reason"
            value={reason}
            autoFocus
            placeholder="Waiting for the tax office to confirm the file layout"
            onChange={(e) => {
              setReason(e.target.value);
              setError(null);
            }}
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setBlocking(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="destructive" onClick={() => void block()}>
              Mark blocked
            </Button>
          </div>
        </div>
      )}
      {task.status === "BLOCKED" && task.blockReason && !blocking && (
        <p className="rounded-md bg-status-failed/10 px-3 py-2 text-sm text-red-700 dark:text-status-failed">
          {task.blockReason}
        </p>
      )}
    </div>
  );
}

/** The checklist: tick, add and remove items. Saving sends the whole list. */
function Checklist({ detail, save }: { detail: TaskDetailResponse; save: (p: TaskUpdatePayload) => Promise<boolean> }) {
  const items = detail.task.checklist;
  const [text, setText] = useState("");
  const put = (next: ChecklistItem[]) => save({ checklist: next.map(({ text, done }) => ({ text, done })) });

  return (
    <DetailSection title={`Checklist ${items.length ? `(${detail.task.checklistDone}/${items.length})` : ""}`}>
      {items.length ? (
        <ul className="space-y-1.5">
          {items.map((item, i) => (
            <li key={item.id ?? i} className="flex items-center gap-2">
              <Label className="flex flex-1 items-center gap-2 text-sm font-normal">
                <Checkbox
                  checked={item.done}
                  disabled={!detail.canEdit}
                  onCheckedChange={(done) => void put(items.map((x, j) => (j === i ? { ...x, done: !!done } : x)))}
                />
                <span className={item.done ? "text-muted-foreground line-through" : undefined}>{item.text}</span>
              </Label>
              {detail.canEdit && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Remove ${item.text}`}
                  onClick={() => void put(items.filter((_, j) => j !== i))}
                >
                  <X />
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No checklist.</p>
      )}
      {detail.canEdit && items.length < 20 && (
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (text.trim() && (await put([...items, { text: text.trim(), done: false }]))) setText("");
          }}
        >
          <Input aria-label="New checklist item" placeholder="Add an item" maxLength={120} value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" variant="outline" disabled={!text.trim()}>
            <Plus data-icon="inline-start" />
            Add
          </Button>
        </form>
      )}
    </DetailSection>
  );
}

/** The people on the task. The manager changes them with the suggestions; taking someone off needs a reason. */
function People({ detail, myId }: { detail: TaskDetailResponse; myId: string | undefined }) {
  const { task } = detail;
  const assign = useAssignTask();
  const current = task.people.map((p) => p.id);
  const [editing, setEditing] = useState(false);
  const [chosen, setChosen] = useState<string[]>(current);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const removing = current.some((id) => !chosen.includes(id));

  async function save(ids: string[], why = "") {
    try {
      await assign.mutateAsync({ id: task.id, memberIds: ids, reason: why });
      setEditing(false);
      setReason("");
      setError(null);
      toast.success("People updated");
    } catch (err) {
      setError(message(err));
    }
  }

  async function confirm() {
    if (removing) {
      const check = changeReasonSchema.safeParse(reason);
      if (!check.success) {
        setError(check.error.issues[0].message);
        return;
      }
      return save(chosen, check.data);
    }
    return save(chosen);
  }

  return (
    <DetailSection title="People">
      {task.people.length ? (
        <ul className="flex flex-wrap gap-2">
          {task.people.map((p) => (
            <li key={p.id} className="flex items-center gap-2 rounded-full bg-muted py-1 pr-3 pl-1 text-sm">
              <MemberAvatar id={p.id} name={p.name} size="sm" />
              {p.name}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Nobody is on this task yet.</p>
      )}

      <div className="flex flex-wrap gap-2">
        {detail.canTake && myId && (
          <Button variant="outline" disabled={assign.isPending} onClick={() => void save([myId])}>
            <Hand data-icon="inline-start" />
            Take it
          </Button>
        )}
        {detail.canPlan && !editing && (
          <Button
            variant="outline"
            onClick={() => {
              setChosen(current);
              setEditing(true);
            }}
          >
            <Users data-icon="inline-start" />
            Change people
          </Button>
        )}
      </div>

      {editing && (
        <div className="space-y-3 rounded-xl border border-border p-3">
          <AssignSuggestions params={{ taskId: task.id }} selected={chosen} onChange={setChosen} limit={6} />
          {removing && (
            <div className="space-y-1">
              <Label htmlFor="reassign-reason" className="text-xs">
                Why are you taking {task.people.filter((p) => !chosen.includes(p.id)).map((p) => p.name).join(", ")} off?
              </Label>
              <Input id="reassign-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
          )}
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button disabled={assign.isPending} onClick={() => void confirm()}>
              {assign.isPending && <Loader2 data-icon="inline-start" className="animate-spin" />}
              Save people
            </Button>
          </div>
        </div>
      )}
      {!editing && error && <p className="text-sm text-destructive">{error}</p>}
    </DetailSection>
  );
}

/** The manager's planning fields, saved as they change. */
function Plan({ detail, save, buckets }: { detail: TaskDetailResponse; save: (p: TaskUpdatePayload) => Promise<boolean>; buckets: { id: string; name: string }[] }) {
  const { task } = detail;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Priority</Label>
        <Select value={task.priority} onValueChange={(v) => void save({ priority: v as typeof task.priority })}>
          <SelectTrigger className="w-full">
            <SelectValue>{(v: typeof task.priority) => PRIORITY_LABELS[v]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {TASK_PRIORITIES.map((p) => (
              <SelectItem key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Bucket</Label>
        <Select value={task.bucket?.id ?? NO_BUCKET} onValueChange={(v) => void save({ bucketId: v === NO_BUCKET ? null : String(v) })}>
          <SelectTrigger className="w-full">
            <SelectValue>{(v: string) => buckets.find((b) => b.id === v)?.name ?? "To do"}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_BUCKET}>To do</SelectItem>
            {buckets.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="plan-due" className="text-xs text-muted-foreground">
          Due
        </Label>
        <Input
          id="plan-due"
          type="date"
          defaultValue={task.dueDate ?? ""}
          onBlur={(e) => e.target.value !== (task.dueDate ?? "") && void save({ dueDate: e.target.value || null })}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="plan-estimate" className="text-xs text-muted-foreground">
          Estimate (hours)
        </Label>
        <Input
          id="plan-estimate"
          inputMode="decimal"
          defaultValue={String(task.estimateHours)}
          onBlur={(e) => {
            const hours = Number(e.target.value);
            if (Number.isFinite(hours) && hours !== task.estimateHours) void save({ estimateHours: hours });
          }}
        />
      </div>
    </div>
  );
}

function DeleteTask({ id, onDeleted }: { id: string; onDeleted: () => void }) {
  const remove = useDeleteTask();
  const [sure, setSure] = useState(false);
  if (!sure) {
    return (
      <Button variant="outline" className="text-destructive" onClick={() => setSure(true)}>
        <Trash2 data-icon="inline-start" />
        Delete task
      </Button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/30 p-3">
      <span className="flex-1 text-sm">Delete {id} for good?</span>
      <Button variant="ghost" onClick={() => setSure(false)}>
        Keep it
      </Button>
      <Button
        variant="destructive"
        disabled={remove.isPending}
        onClick={() =>
          remove.mutate(id, {
            onSuccess: () => {
              toast.success(`Deleted ${id}`);
              onDeleted();
            },
            onError: (e) => toast.error(message(e)),
          })
        }
      >
        Delete
      </Button>
    </div>
  );
}

function Body({
  detail,
  myId,
  buckets,
  canComment,
  onDeleted,
}: {
  detail: TaskDetailResponse;
  myId: string | undefined;
  buckets: { id: string; name: string }[];
  canComment: boolean;
  onDeleted: () => void;
}) {
  const { task } = detail;
  const update = useUpdateTask();
  const comment = useAddTaskComment();

  async function save(payload: TaskUpdatePayload) {
    try {
      await update.mutateAsync({ id: task.id, payload });
      return true;
    } catch (err) {
      toast.error(message(err));
      return false;
    }
  }

  const links = [
    task.api && { label: "API", value: task.api.name },
    task.request && { label: "Request", value: `${task.request.id}, ${task.request.title}` },
    task.directive && { label: "Directive", value: `${task.directive.id}, ${task.directive.title}` },
    task.incident && { label: "Incident", value: `${task.incident.id}, ${task.incident.title}` },
  ].filter((x): x is { label: string; value: string } => !!x);

  return (
    <>
      <ProgressControl key={`${task.id}-${task.status}`} detail={detail} save={save} />

      {detail.canPlan ? (
        <Plan key={task.updatedAt} detail={detail} save={save} buckets={buckets} />
      ) : (
        <DetailFields
          fields={[
            { label: "Priority", value: <PriorityBadge priority={task.priority} /> },
            { label: "Bucket", value: task.bucket?.name ?? "To do" },
            { label: "Due", value: task.dueDate ? formatDateLabel(task.dueDate) : "No due date" },
            { label: "Estimate", value: `${task.estimateHours} h` },
          ]}
        />
      )}

      <People key={task.people.map((p) => p.id).join()} detail={detail} myId={myId} />

      {task.description && (
        <DetailSection title="Notes">
          <p className="text-sm leading-relaxed whitespace-pre-line">{task.description}</p>
        </DetailSection>
      )}

      <Checklist detail={detail} save={save} />

      <DetailSection title="Details">
        <DetailFields
          fields={[
            ...links.map((l) => ({ ...l, wide: true })),
            { label: "Start", value: task.startDate ? formatDateLabel(task.startDate) : null },
            { label: "Added", value: `${formatDateTime(task.createdAt)}${task.createdBy ? ` by ${task.createdBy}` : ""}` },
            { label: "Finished", value: task.completedAt ? formatDateTime(task.completedAt) : null },
          ]}
        />
      </DetailSection>

      <NoteThread
        notes={task.comments}
        onAdd={canComment ? (text) => comment.mutateAsync({ id: task.id, text }) : undefined}
      />
      <ActivityList title="Activity" lines={task.activity} />

      {detail.canPlan && <DeleteTask id={task.id} onDeleted={onDeleted} />}
    </>
  );
}

export function TaskSheet({
  id,
  myId,
  buckets,
  canComment,
  onClose,
}: {
  id: string | null;
  myId: string | undefined;
  buckets: { id: string; name: string }[];
  /** Anyone on the team can comment; directors only read. */
  canComment: boolean;
  onClose: () => void;
}) {
  const query = useTask(id);
  const task = query.data?.task;

  return (
    <DetailSheet
      open={!!id}
      onOpenChange={(open) => !open && onClose()}
      className="data-[side=right]:sm:max-w-xl"
      title={task?.title ?? id ?? "Task"}
      badge={task && <TaskStatusBadge status={task.status} />}
      description={task ? task.id : undefined}
    >
      {query.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : query.error ? (
        <Alert variant="destructive">
          <AlertDescription>{message(query.error)}</AlertDescription>
        </Alert>
      ) : (
        query.data && <Body detail={query.data} myId={myId} buckets={buckets} canComment={canComment} onDeleted={onClose} />
      )}
    </DetailSheet>
  );
}
