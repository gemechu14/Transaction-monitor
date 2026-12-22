"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { DirectiveProgress, DirectiveStateBadge } from "@/components/directives/directives-table";
import { OverdueBadge } from "@/components/integration/request-badges";
import { ActivityList, NoteThread } from "@/components/shared/note-thread";
import { StepActions } from "@/components/shared/step-actions";
import { DetailFields, DetailSection, DetailSheet } from "@/components/shared/detail-sheet";
import { NewTaskDialog } from "@/components/tasks/new-task-dialog";
import { PriorityBadge, TaskStatusBadge } from "@/components/tasks/task-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAddDirectiveComment, useAdvanceDirective, useDirective, useTasks } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { formatDateLabel, formatDateTime } from "@/lib/date";
import type { DirectiveDetailResponse } from "@/types/directives";

const message = (err: unknown) => (err instanceof AuthApiError ? err.message : "Something went wrong. Please try again.");

/** The steps open to the caller; reporting waits for the open tasks. */
function Actions({ detail }: { detail: DirectiveDetailResponse }) {
  const advance = useAdvanceDirective();
  const { directive } = detail;
  const openTasks = directive.taskCount - directive.doneCount;
  return (
    <StepActions
      steps={detail.actions}
      danger={["cancel", "reopen"]}
      maxNote={800}
      hint={(id) =>
        id === "report" &&
        openTasks > 0 && (
          <p className="text-sm text-muted-foreground">
            {openTasks} {openTasks === 1 ? "task is" : "tasks are"} still open. Finish them first.
          </p>
        )
      }
      onRun={async (action, note) => {
        try {
          await advance.mutateAsync({ id: directive.id, action, note });
        } catch (err) {
          throw new Error(message(err));
        }
        toast.success(`${directive.id}: ${detail.actions.find((a) => a.id === action)?.label.toLowerCase()}`);
      }}
    />
  );
}

/** The tasks the manager made for the directive, with a way to add more. */
function Tasks({ detail, myId }: { detail: DirectiveDetailResponse; myId: string | undefined }) {
  const { directive } = detail;
  const [adding, setAdding] = useState(false);
  // The new task form needs the board's members and link lists; only load it for the manager.
  const board = useTasks({}, detail.canAddTasks);
  const canAdd = detail.canAddTasks && !!board.data;

  return (
    <DetailSection title="Tasks">
      <DirectiveProgress d={directive} />
      {directive.tasks.length > 0 && (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {directive.tasks.map((t) => (
            <li key={t.id}>
              <Link
                href={`/task-board?open=${t.id}`}
                className="flex items-start justify-between gap-3 px-3 py-2.5 text-sm hover:bg-muted/60"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-foreground">{t.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {t.id}, {t.people.length ? t.people.join(", ") : "nobody yet"}
                    {t.dueDate && `, due ${formatDateLabel(t.dueDate)}`}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <TaskStatusBadge status={t.status} />
                  {t.overdue && <OverdueBadge />}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {detail.canAddTasks && (
        <Button variant="outline" disabled={!canAdd} onClick={() => setAdding(true)}>
          <Plus data-icon="inline-start" />
          Add task
        </Button>
      )}
      {adding && board.data && (
        <NewTaskDialog
          board={board.data}
          defaults={{ directiveId: directive.id, priority: directive.priority, dueDate: directive.dueDate }}
          myId={myId}
          onClose={() => setAdding(false)}
          onCreated={(id) => {
            setAdding(false);
            toast.success(`${id} added to ${directive.id}`);
          }}
        />
      )}
    </DetailSection>
  );
}

function Body({ detail, myId }: { detail: DirectiveDetailResponse; myId: string | undefined }) {
  const { directive } = detail;
  const comment = useAddDirectiveComment();
  return (
    <>
      <Actions key={directive.state} detail={detail} />

      <DetailFields
        fields={[
          { label: "Priority", value: <PriorityBadge priority={directive.priority} /> },
          {
            label: "Needed by",
            value: (
              <span className="flex flex-wrap items-center gap-2">
                {formatDateLabel(directive.dueDate)}
                {directive.overdue && <OverdueBadge />}
              </span>
            ),
          },
          { label: "From", value: directive.issuedBy.name },
          { label: "Sent", value: formatDateTime(directive.createdAt) },
          { label: "Closed", value: directive.closedAt ? formatDateTime(directive.closedAt) : null },
        ]}
      />

      <DetailSection title="Result expected">
        <p className="text-sm leading-relaxed whitespace-pre-line">{directive.detail}</p>
      </DetailSection>

      <Tasks detail={detail} myId={myId} />

      <NoteThread
        notes={directive.comments}
        onAdd={detail.canComment ? (text) => comment.mutateAsync({ id: directive.id, text }) : undefined}
        empty="No comments yet. The manager and directors can talk here."
      />
      <ActivityList lines={directive.history} />
    </>
  );
}

export function DirectiveSheet({ id, myId, onClose }: { id: string | null; myId: string | undefined; onClose: () => void }) {
  const query = useDirective(id);
  const directive = query.data?.directive;

  return (
    <DetailSheet
      open={!!id}
      onOpenChange={(open) => !open && onClose()}
      className="data-[side=right]:sm:max-w-xl"
      title={directive?.title ?? id ?? "Directive"}
      badge={directive && <DirectiveStateBadge state={directive.state} />}
      description={directive?.id}
    >
      {query.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : query.error ? (
        <Alert variant="destructive">
          <AlertDescription>{message(query.error)}</AlertDescription>
        </Alert>
      ) : (
        query.data && <Body detail={query.data} myId={myId} />
      )}
    </DetailSheet>
  );
}
