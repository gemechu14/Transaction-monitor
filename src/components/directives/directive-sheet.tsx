"use client";

import { toast } from "sonner";

import { DirectiveStateBadge } from "@/components/directives/directives-table";
import { OverdueBadge } from "@/components/integration/request-badges";
import { ActivityList, NoteThread } from "@/components/shared/note-thread";
import { PriorityBadge } from "@/components/shared/priority-badge";
import { StepActions } from "@/components/shared/step-actions";
import { DetailFields, DetailSection, DetailSheet } from "@/components/shared/detail-sheet";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useAddDirectiveComment, useAdvanceDirective, useDirective } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { formatDateLabel, formatDateTime } from "@/lib/date";
import type { DirectiveDetailResponse } from "@/types/directives";

const message = (err: unknown) => (err instanceof AuthApiError ? err.message : "Something went wrong. Please try again.");

/** The steps open to the caller. */
function Actions({ detail }: { detail: DirectiveDetailResponse }) {
  const advance = useAdvanceDirective();
  const { directive } = detail;
  return (
    <StepActions
      steps={detail.actions}
      danger={["cancel", "reopen"]}
      maxNote={800}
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

function Body({ detail }: { detail: DirectiveDetailResponse }) {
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

      <NoteThread
        notes={directive.comments}
        onAdd={detail.canComment ? (text) => comment.mutateAsync({ id: directive.id, text }) : undefined}
        empty="No comments yet. The manager and directors can talk here."
      />
      <ActivityList lines={directive.history} />
    </>
  );
}

export function DirectiveSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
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
        query.data && <Body detail={query.data} />
      )}
    </DetailSheet>
  );
}
