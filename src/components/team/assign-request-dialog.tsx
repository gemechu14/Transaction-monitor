"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, ClipboardList, ExternalLink } from "lucide-react";

import { RequestActionPanel } from "@/components/integration/request-action-panel";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Button } from "@/components/ui/button";
import { DialogIcon } from "@/components/settings/user-management-card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { REQUEST_TYPE_LABELS } from "@/config/request-stages";
import { useRequest, useRequests } from "@/hooks";
import { formatDateLabel } from "@/lib/date";

/** Requests the manager still has to score and give an owner. */
const WAITING = { stage: ["TRIAGE" as const, "REVIEW" as const] };

function WaitingList({ onPick }: { onPick: (id: string) => void }) {
  const query = useRequests(WAITING);
  const rows = (query.data?.rows ?? []).filter((r) => !r.owner).sort((a, b) => (a.neededBy ?? "9999").localeCompare(b.neededBy ?? "9999"));

  if (query.error && !query.data) {
    return <QueryErrorAlert title="Waiting requests couldn't load" error={query.error} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />;
  }
  if (!query.data) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
    );
  }
  if (!rows.length) {
    return <p className="rounded-xl bg-muted px-4 py-6 text-center text-sm text-muted-foreground">No requests are waiting for an owner.</p>;
  }
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
      {rows.map((r) => (
        <li key={r.id}>
          <button
            type="button"
            onClick={() => onPick(r.id)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/70 focus-visible:bg-muted/70 focus-visible:outline-none"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-foreground">{r.title}</span>
              <span className="block text-xs text-muted-foreground">
                {r.id}, {REQUEST_TYPE_LABELS[r.type]}
                {r.requesterOrg && `, from ${r.requesterOrg}`}{r.neededBy && `, needed by ${formatDateLabel(r.neededBy)}`}
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function AssignOne({ id, memberId, onBack, onDone }: { id: string; memberId: string; onBack: () => void; onDone: () => void }) {
  const query = useRequest(id);
  const detail = query.data;
  const canAssign = detail?.actions.some((a) => a.needs.includes("owner"));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" className="-ml-2" onClick={onBack}>
          <ArrowLeft data-icon="inline-start" />
          Other requests
        </Button>
        <Button variant="ghost" size="sm" className="ml-auto" nativeButton={false} render={<Link href={`/requests?open=${id}`} />}>
          Open the request
          <ExternalLink data-icon="inline-end" />
        </Button>
      </div>
      {query.error && !detail ? (
        <QueryErrorAlert title="This request couldn't load" error={query.error} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
      ) : !detail ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : (
        <>
          <div>
            <p className="font-medium text-foreground">{detail.request.title}</p>
            <p className="text-xs text-muted-foreground">
              {detail.request.id}, {REQUEST_TYPE_LABELS[detail.request.type]}
              {detail.request.requesterOrg && `, from ${detail.request.requesterOrg}`}
            </p>
          </div>
          {canAssign ? (
            <RequestActionPanel detail={detail} ownerId={memberId} assignOnly onDone={onDone} />
          ) : (
            <p className="rounded-xl bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
              This request can&apos;t be assigned from here any more. Open it to see where it stands.
            </p>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Gives a member a waiting request straight from their page: pick the request, score and size
 * it, and set the target date, with the member already chosen as owner.
 */
export function AssignRequestDialog({ member, onClose }: { member: { id: string; name: string }; onClose: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] max-w-2xl overflow-x-hidden overflow-y-auto rounded-2xl p-6 ring-border">
        <DialogHeader className="flex-row items-start gap-3">
          <DialogIcon>
            <ClipboardList className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">Assign a request to {member.name}</DialogTitle>
            <DialogDescription className="text-[13px]">
              {picked
                ? `Score and size it, then set the target date. ${member.name} is chosen as owner and gets an email.`
                : "Requests waiting for an owner, the soonest needed first."}
            </DialogDescription>
          </div>
        </DialogHeader>
        {picked ? (
          <AssignOne id={picked} memberId={member.id} onBack={() => setPicked(null)} onDone={onClose} />
        ) : (
          <WaitingList onPick={setPicked} />
        )}
      </DialogContent>
    </Dialog>
  );
}
