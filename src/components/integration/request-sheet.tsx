"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, ClipboardList, ListOrdered, Loader2, MessageSquare, Scale, type LucideIcon } from "lucide-react";

import { RequestApis } from "@/components/integration/request-apis";
import { RequestFiles } from "@/components/integration/request-files";
import { GateChecks, gateBefore, nextGate } from "@/components/integration/request-gates";
import { RequestIntake } from "@/components/integration/request-intake";
import { RequestActionPanel } from "@/components/integration/request-action-panel";
import { RequestFrom, RequestStageBadge, ScoreBar } from "@/components/integration/request-badges";
import { RequestProgress } from "@/components/integration/request-progress";
import { DetailFields, DetailSection, DetailSheet } from "@/components/shared/detail-sheet";
import { SlaBadge } from "@/components/shared/sla-badge";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { REQUEST_TYPE_LABELS, SCORE_CRITERIA } from "@/config/request-stages";
import { useAddRequestComment, useMe, useRequest } from "@/hooks";
import { formatAddisDate, formatDateLabel } from "@/lib/date";
import { formatCurrency, formatNumber } from "@/lib/format";
import { sourceLabel } from "@/lib/source-label";
import { cn } from "@/lib/utils";
import type { RequestDetailResponse } from "@/types/integration";
import { explainSaveError } from "@/lib/api/error-message";

const dateTime = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

function Stat({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-border p-3">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </p>
      <div className="mt-0.5 truncate text-sm font-semibold text-foreground">{children}</div>
    </div>
  );
}

function Comments({ detail }: { detail: RequestDetailResponse }) {
  const { request } = detail;
  const [text, setText] = useState("");
  const add = useAddRequestComment(request.id);
  // Directors follow requests; they talk to the manager directly instead of commenting.
  const canComment = useMe().data?.user.role !== "DIRECTOR";

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    add.mutate(text.trim(), { onSuccess: () => setText("") });
  }

  return (
    <DetailSection title="Comments">
      {request.comments.length ? (
        <ul className="space-y-2.5">
          {request.comments.map((c) => (
            <li key={c.id} className="rounded-xl bg-muted px-4 py-3 text-sm">
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{c.by.name}</span>, {formatDateTime(c.at)}
              </p>
              <p className="mt-1 whitespace-pre-line">{c.text}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No comments yet.</p>
      )}
      {canComment && (
        <form onSubmit={submit} className="flex gap-2">
          <Input
            aria-label="Comment"
            placeholder="Write a comment"
            maxLength={2000}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Button type="submit" variant="outline" disabled={!text.trim() || add.isPending}>
            {add.isPending ? <Loader2 className="animate-spin" /> : <MessageSquare data-icon="inline-start" />}
            Send
          </Button>
        </form>
      )}
      {add.error && <p className="text-sm text-destructive">{explainSaveError(add.error)}</p>}
    </DetailSection>
  );
}

/** Where the request stands: queue, priority, owner and target. */
export function RequestStats({ detail }: { detail: RequestDetailResponse }) {
  const { request } = detail;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Stat icon={ListOrdered} label="Queue">
        {request.queuePosition ? `${request.queuePosition} of ${request.queueLength}` : "Finished"}
      </Stat>
      <Stat icon={Scale} label="Priority">
        {request.score === null ? "Not scored" : request.score.toFixed(2)}
      </Stat>
      <Stat icon={ClipboardList} label="Owner">
        {request.owner?.name ?? "Not yet"}
        {request.owner && (request.assignedAt || request.estimateHours) && (
          <span className="block text-xs font-normal text-muted-foreground">
            {[
              request.assignedAt && `Assigned ${formatAddisDate(request.assignedAt)}`,
              request.estimateHours && `${request.estimateHours} h estimated`,
            ]
              .filter(Boolean)
              .join(", ")}
          </span>
        )}
      </Stat>
      <Stat icon={CalendarDays} label="Target">
        <span className={cn(request.overdue && "text-status-failed")}>
          {request.targetDate ? formatDateLabel(request.targetDate) : "Not set"}
          {request.overdue && " (overdue)"}
        </span>
      </Stat>
    </div>
  );
}

/** What was asked, by whom, and when it is needed. */
export function RequestSummary({ detail }: { detail: RequestDetailResponse }) {
  const { request } = detail;
  return (
    <DetailSection title="Request">
      <p className="text-sm leading-relaxed whitespace-pre-line">{request.reason}</p>
      <DetailFields
        fields={[
          { label: "From", value: <RequestFrom request={request} />, wide: true },
          { label: "Type", value: REQUEST_TYPE_LABELS[request.type] },
          ...(request.source ? [{ label: "App", value: sourceLabel(request.source) }] : []),
          { label: "Needed by", value: request.neededBy ? formatDateLabel(request.neededBy) : "No date given" },
          ...(request.sla ? [{ label: "Service level", value: <SlaBadge clock={request.sla} /> }] : []),
          ...(request.expectedVolume !== null
            ? [{ label: "Expected volume", value: `${formatNumber(request.expectedVolume)} a month` }]
            : []),
          ...(request.expectedValue !== null
            ? [{ label: "Expected value", value: `${formatCurrency(request.expectedValue)} a month`, wide: true }]
            : []),
          { label: "Submitted", value: formatDateTime(request.createdAt) },
        ]}
      />
    </DetailSection>
  );
}

/** How the score was made up. Nothing until the request is scored. */
export function RequestPriority({ detail }: { detail: RequestDetailResponse }) {
  const { request, weights } = detail;
  if (!request.scoreInput) return null;
  return (
    <DetailSection title="Priority">
      <ScoreBar score={request.score} />
      <ul className="space-y-1.5 text-sm">
        {SCORE_CRITERIA.map(({ key, label }) => (
          <li key={key} className="flex items-center gap-3">
            <span className="w-40">{label}</span>
            <span className="flex gap-1" aria-label={`${request.scoreInput![key]} of 5`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  className={cn("h-2 w-6 rounded-full", n <= request.scoreInput![key] ? "bg-primary" : "bg-primary/15")}
                />
              ))}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {request.scoreInput![key]} × {weights[key]}%
            </span>
          </li>
        ))}
      </ul>
    </DetailSection>
  );
}

/** Every step taken, newest first. */
export function RequestHistory({ detail }: { detail: RequestDetailResponse }) {
  const { request } = detail;
  return (
    <DetailSection title="History">
      <ul className="space-y-2.5">
        {[...request.history].reverse().map((event) => (
          <li key={event.id} className="flex gap-3 text-sm">
            <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
            <span>
              <span className="font-medium text-foreground">{event.action}</span> by {event.by.name}
              <span className="text-muted-foreground">, {formatDateTime(event.at)}</span>
              {event.note && <span className="block text-muted-foreground">{event.note}</span>}
            </span>
          </li>
        ))}
      </ul>
    </DetailSection>
  );
}

export { Comments as RequestComments };

const isApiRequest = (r: RequestDetailResponse["request"]) => r.type === "NEW_API" || r.type === "CHANGE_API";

/**
 * The side panel shows only what the request's stage needs; the full page has everything.
 * Waiting for a decision: the integration details, for sizing. Design: the files behind the
 * sign-off. Build, test and other work: the APIs being built.
 */
function StageExtras({ detail }: { detail: RequestDetailResponse }) {
  const { request } = detail;
  switch (request.stage) {
    case "TRIAGE":
    case "REVIEW":
    case "INFO_NEEDED":
      return isApiRequest(request) ? <RequestIntake detail={detail} /> : null;
    case "DESIGN":
      return <RequestFiles detail={detail} />;
    case "BUILD":
    case "TEST":
    case "IN_WORK":
      return <RequestApis detail={detail} />;
    default:
      return null;
  }
}

/** Without a step to take here, the gate the next step needs still shows, so its checks can be followed or ticked. */
function GateForViewers({ detail }: { detail: RequestDetailResponse }) {
  const upcoming = nextGate(detail);
  if (detail.actions.length > 0 || !upcoming?.blocking) return null;
  return (
    <div className="space-y-1.5">
      <GateChecks detail={detail} gate={upcoming.gate} />
      <p className="text-xs text-muted-foreground">Needed {gateBefore(upcoming.gate.opens)}.</p>
    </div>
  );
}

function Body({ detail }: { detail: RequestDetailResponse }) {
  const { request } = detail;
  return (
    <>
      <RequestProgress flow={detail.flow} stage={request.stage} returnStage={request.returnStage} />
      <RequestStats detail={detail} />
      {detail.actions.length > 0 && <RequestActionPanel key={`${request.id}-${request.stage}`} detail={detail} />}
      <GateForViewers detail={detail} />
      <RequestSummary detail={detail} />
      <StageExtras detail={detail} />
      <Comments detail={detail} />
      <Button variant="outline" className="w-full" nativeButton={false} render={<Link href={`/requests/${request.id}`} />}>
        Open full page: all gates, APIs, files, priority and history
        <ArrowRight data-icon="inline-end" />
      </Button>
    </>
  );
}

/** The side panel for one request: progress, the next step if it's yours, what this stage needs, and comments. */
export function RequestSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const query = useRequest(id);
  const detail = id ? query.data : undefined;
  const request = detail?.request;

  return (
    <DetailSheet
      open={!!id}
      onOpenChange={(open) => !open && onClose()}
      className="data-[side=right]:sm:max-w-2xl"
      title={request?.title ?? id ?? ""}
      badge={request && <RequestStageBadge stage={request.stage} />}
      description={
        request &&
        `${request.id}, ${REQUEST_TYPE_LABELS[request.type]}, from ${request.requesterOrg ?? request.requester.name}${
          request.source ? ` for ${sourceLabel(request.source)}` : ""
        }`
      }
    >
      {query.error ? (
        <QueryErrorAlert
          title="This request couldn't load"
          error={query.error}
          isRetrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      ) : detail ? (
        <Body detail={detail} />
      ) : (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
          <Skeleton className="h-32 w-full" />
        </div>
      )}
    </DetailSheet>
  );
}
