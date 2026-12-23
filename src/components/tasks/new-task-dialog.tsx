"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ListTodo, Loader2 } from "lucide-react";

import { DialogIcon, FIELD_LABEL } from "@/components/settings/user-management-card";
import { AssignSuggestions } from "@/components/tasks/assign-suggestions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PRIORITY_LABELS, STATUS_LABELS, TASK_PRIORITIES, TASK_STATUSES } from "@/config/tasks";
import { useCreateTask } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { toISODate } from "@/lib/date";
import { validateTask, type TaskForm } from "@/lib/validation/tasks";
import type { NewTaskPayload, TaskListResponse } from "@/types/tasks";

const NONE = "none";

/** The value after `ms` without changes, so suggestions don't reload on every key. */
function useDebounced<T>(value: T, ms = 400): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

interface Option {
  id: string;
  label: string;
}

function OptionSelect({
  id,
  value,
  onChange,
  options,
  empty,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  empty: string;
  invalid?: boolean;
}) {
  return (
    <Select value={value || NONE} onValueChange={(v) => onChange(v === NONE ? "" : String(v))}>
      <SelectTrigger id={id} className="w-full" aria-invalid={invalid}>
        <SelectValue>{(v: string) => options.find((o) => o.id === v)?.label ?? empty}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>{empty}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.id} value={o.id}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function NewTaskDialog({
  board,
  defaults,
  myId,
  onClose,
  onCreated,
}: {
  board: TaskListResponse;
  defaults: Partial<NewTaskPayload>;
  myId: string | undefined;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const today = toISODate(new Date());
  const canPlan = board.canPlan;
  const [form, setForm] = useState<TaskForm>({
    title: "",
    description: "",
    status: defaults.status ?? "TODO",
    priority: defaults.priority ?? "MEDIUM",
    bucketId: defaults.bucketId ?? "",
    startDate: today,
    dueDate: "",
    estimateHours: "8",
    requestId: defaults.requestId ?? "",
    apiId: defaults.apiId ?? "",
    directiveId: defaults.directiveId ?? "",
    incidentId: defaults.incidentId ?? "",
    memberIds: canPlan ? (defaults.memberIds ?? []) : [],
    today,
  });
  const [error, setError] = useState<{ field?: keyof TaskForm; message: string } | null>(null);
  const create = useCreateTask();

  const set = <K extends keyof TaskForm>(field: K, value: TaskForm[K]) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (!error?.field || error.field === field) setError(null);
  };
  const invalid = (field: keyof TaskForm) => error?.field === field || undefined;

  const title = useDebounced(form.title.trim());
  const estimate = Number(form.estimateHours);
  const suggestionParams = {
    title,
    priority: form.priority,
    estimateHours: Number.isFinite(estimate) && estimate >= 0.5 ? estimate : undefined,
    dueDate: form.dueDate || undefined,
    apiId: form.apiId || undefined,
    requestId: board.requests.find((r) => r.id === form.requestId)?.code,
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = validateTask(form);
    if (!check.success) {
      setError({ field: check.field, message: check.message });
      return;
    }
    try {
      const { id } = await create.mutateAsync(check.data);
      onCreated(id);
    } catch (err) {
      setError({ message: err instanceof AuthApiError ? err.message : "Something went wrong. Please try again." });
    }
  }

  const field = (id: keyof TaskForm, label: string, control: ReactNode, className = "space-y-1.5") => (
    <div className={className}>
      <Label htmlFor={`task-${id}`} className={FIELD_LABEL}>
        {label}
      </Label>
      {control}
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[980px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <ListTodo className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">New task</DialogTitle>
            <DialogDescription className="text-[13px]">
              {canPlan
                ? "Pick people from the suggestions: who is free, who did similar work, and who has the experience."
                : "Add work you are doing, or leave it for the manager to assign."}
            </DialogDescription>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="max-h-[calc(100dvh-160px)] overflow-y-auto px-6">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="grid content-start gap-4 sm:grid-cols-2">
              {field(
                "title",
                "Task",
                <Input
                  id="task-title"
                  value={form.title}
                  placeholder="Map tax office response codes"
                  aria-invalid={invalid("title")}
                  onChange={(e) => set("title", e.target.value)}
                />,
                "space-y-1.5 sm:col-span-2",
              )}
              {field(
                "description",
                "Notes",
                <Textarea id="task-description" rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />,
                "space-y-1.5 sm:col-span-2",
              )}
              {field(
                "apiId",
                "API",
                <OptionSelect
                  id="task-apiId"
                  value={form.apiId}
                  onChange={(v) => set("apiId", v)}
                  options={board.apis.map((a) => ({ id: a.id, label: a.name }))}
                  empty="No API"
                />,
              )}
              {field(
                "requestId",
                "Request",
                <OptionSelect
                  id="task-requestId"
                  value={form.requestId}
                  onChange={(v) => set("requestId", v)}
                  options={board.requests.map((r) => ({ id: r.id, label: `${r.code}, ${r.title}` }))}
                  empty="No request"
                  invalid={invalid("requestId")}
                />,
              )}
              {canPlan &&
                board.directives.length > 0 &&
                field(
                  "directiveId",
                  "Directive",
                  <OptionSelect
                    id="task-directiveId"
                    value={form.directiveId}
                    onChange={(v) => set("directiveId", v)}
                    options={board.directives.map((d) => ({ id: d.id, label: `${d.code}, ${d.title}` }))}
                    empty="No directive"
                  />,
                )}
              {board.incidents.length > 0 &&
                field(
                  "incidentId",
                  "Incident",
                  <OptionSelect
                    id="task-incidentId"
                    value={form.incidentId}
                    onChange={(v) => set("incidentId", v)}
                    options={board.incidents.map((i) => ({ id: i.id, label: `${i.code}, ${i.title}` }))}
                    empty="No incident"
                  />,
                )}
              {field(
                "bucketId",
                "Bucket",
                <OptionSelect
                  id="task-bucketId"
                  value={form.bucketId}
                  onChange={(v) => set("bucketId", v)}
                  options={board.buckets.map((b) => ({ id: b.id, label: b.name }))}
                  empty="To do"
                />,
              )}
              {field(
                "priority",
                "Priority",
                <OptionSelect
                  id="task-priority"
                  value={form.priority}
                  onChange={(v) => set("priority", (v || "MEDIUM") as TaskForm["priority"])}
                  options={TASK_PRIORITIES.map((p) => ({ id: p, label: PRIORITY_LABELS[p] }))}
                  empty="Medium"
                />,
              )}
              {field(
                "status",
                "Progress",
                <OptionSelect
                  id="task-status"
                  value={form.status}
                  onChange={(v) => set("status", (v || "TODO") as TaskForm["status"])}
                  options={TASK_STATUSES.filter((s) => s !== "BLOCKED" && s !== "DONE").map((s) => ({ id: s, label: STATUS_LABELS[s] }))}
                  empty="To do"
                />,
              )}
              {field(
                "estimateHours",
                "Estimate (hours)",
                <Input
                  id="task-estimateHours"
                  inputMode="decimal"
                  value={form.estimateHours}
                  aria-invalid={invalid("estimateHours")}
                  onChange={(e) => set("estimateHours", e.target.value)}
                />,
              )}
              {field(
                "startDate",
                "Start",
                <Input
                  id="task-startDate"
                  type="date"
                  value={form.startDate}
                  aria-invalid={invalid("startDate")}
                  onChange={(e) => set("startDate", e.target.value)}
                />,
              )}
              {field(
                "dueDate",
                "Due",
                <Input
                  id="task-dueDate"
                  type="date"
                  min={today}
                  value={form.dueDate}
                  aria-invalid={invalid("dueDate")}
                  onChange={(e) => set("dueDate", e.target.value)}
                />,
              )}
            </div>

            <div className="space-y-3 lg:border-l lg:border-border lg:pl-6">
              {canPlan ? (
                <AssignSuggestions
                  params={suggestionParams}
                  enabled={title.length >= 3 || !!form.apiId}
                  selected={form.memberIds}
                  onChange={(ids) => set("memberIds", ids)}
                />
              ) : (
                myId && (
                  <Label className="flex items-center gap-2 rounded-lg border border-border p-3 text-sm font-normal">
                    <Checkbox
                      checked={form.memberIds.includes(myId)}
                      onCheckedChange={(checked) => set("memberIds", checked ? [myId] : [])}
                    />
                    Assign it to me
                  </Label>
                )
              )}
              {canPlan && form.memberIds.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Chosen:{" "}
                  {form.memberIds.map((id) => board.members.find((m) => m.id === id)?.name ?? id).join(", ")}
                </p>
              )}
            </div>
          </div>

          {error && (
            <Alert variant="destructive" className="mt-4">
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}

          <DialogFooter className="-mx-6 mt-5 flex-row justify-end border-t border-line-soft px-6 pt-4 pb-5 max-[620px]:[&>*]:flex-1">
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending && <Loader2 data-icon="inline-start" className="animate-spin" />}
              Add task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
