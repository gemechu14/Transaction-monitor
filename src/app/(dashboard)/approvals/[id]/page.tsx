"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, CheckCircle2, Loader2, MessageSquare, Quote, X, XCircle, Zap } from "lucide-react";
import { toast } from "sonner";

import { ChangeStatusBadge, ChangeView } from "@/components/integration/api-change-view";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAddApprovalComment, useApproval, useReviewChange } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import type { ApiChange } from "@/types/integration";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Addis_Ababa",
});
const when = (iso: string) => dateTime.format(new Date(iso));

/** The manager's decision: approve to apply it, or reject with a note to the member. */
function ReviewPanel({ change }: { change: ApiChange }) {
  const review = useReviewChange();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function decide(decision: "approve" | "reject") {
    if (decision === "reject" && note.trim().length < 3) return setError("Say why you reject it, so the member knows.");
    try {
      await review.mutateAsync({ id: change.id, decision, note: note.trim() });
      toast.success(decision === "approve" ? `${change.apiName}: change applied` : `${change.apiName}: change rejected`);
    } catch (err) {
      setError(err instanceof AuthApiError ? err.message : "That didn't work. Please try again.");
    }
  }

  return (
    <Card className="border-primary/40 ring-primary/20">
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Your decision</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Textarea
          aria-label="Note to the member"
          placeholder="Note to the member (needed to reject)"
          className="min-h-20"
          maxLength={500}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setError(null);
          }}
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" disabled={review.isPending} onClick={() => void decide("reject")}>
            <X data-icon="inline-start" />
            Reject
          </Button>
          <Button disabled={review.isPending} onClick={() => void decide("approve")}>
            {review.isPending ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Check data-icon="inline-start" />}
            Approve
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Approving applies the change to the catalog at once.</p>
      </CardContent>
    </Card>
  );
}

/** How the change ended: approved, rejected, applied without review, or still waiting. */
function Outcome({ change }: { change: ApiChange }) {
  if (change.status === "PENDING") {
    return (
      <Card>
        <CardContent className="text-sm text-muted-foreground">Waiting for the manager. The API stays as it is until then.</CardContent>
      </Card>
    );
  }
  const applied = change.status === "APPLIED";
  const Icon = applied ? Zap : change.status === "APPROVED" ? CheckCircle2 : XCircle;
  return (
    <Card>
      <CardContent className="flex items-start gap-3">
        <Icon
          className={
            applied ? "mt-0.5 size-5 text-primary" : change.status === "APPROVED" ? "mt-0.5 size-5 text-status-success" : "mt-0.5 size-5 text-destructive"
          }
        />
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-foreground">
            {applied ? "Applied without review" : `${change.status === "APPROVED" ? "Approved" : "Rejected"} by ${change.reviewedBy?.name ?? "the manager"}`}
          </p>
          <p className="text-xs text-muted-foreground">
            {applied
              ? "The manager's own change, or one made while the API was in development."
              : change.reviewedAt && when(change.reviewedAt)}
          </p>
          {change.reviewNote && <p className="mt-2 whitespace-pre-line text-foreground-2">{change.reviewNote}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

/** The conversation between the member and the manager on this change. */
function Conversation({ change }: { change: ApiChange }) {
  const add = useAddApprovalComment(change.id);
  const [text, setText] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (text.trim().length < 2) return;
    add.mutate(text.trim(), {
      onSuccess: () => setText(""),
      onError: (err) => toast.error(err instanceof AuthApiError ? err.message : "The comment wasn't saved. Please try again."),
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <MessageSquare className="size-4" />
          Comments ({change.comments.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {change.comments.length ? (
          <ul className="space-y-2.5">
            {change.comments.map((c) => {
              const mine = c.by.id === change.askedBy.id;
              return (
                <li key={c.id} className={mine ? "rounded-xl bg-muted px-3 py-2.5 text-sm" : "rounded-xl bg-primary-soft/60 px-3 py-2.5 text-sm"}>
                  <p className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{c.by.name}</span>, {when(c.at)}
                  </p>
                  <p className="mt-1 whitespace-pre-line">{c.text}</p>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No comments yet. Ask a question or explain more here.</p>
        )}
        <form onSubmit={submit} className="space-y-2">
          <Textarea
            aria-label="Comment"
            placeholder="Write a comment"
            className="min-h-16"
            maxLength={2000}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Button type="submit" variant="outline" size="sm" disabled={text.trim().length < 2 || add.isPending}>
            {add.isPending ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <MessageSquare data-icon="inline-start" />}
            Comment
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

/** One change to an API: before and after, the reason, the conversation and the decision. */
export default function ApprovalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const query = useApproval(id);
  const data = query.data;
  const change = data?.change;

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" className="-ml-2" nativeButton={false} render={<Link href="/approvals" />}>
        <ArrowLeft data-icon="inline-start" />
        Approvals
      </Button>

      {query.error && !data ? (
        <QueryErrorAlert title="This change couldn't load" error={query.error} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
      ) : !change || !data ? (
        <div className="space-y-4">
          <Skeleton className="h-12 w-96" />
          <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
            <Skeleton className="h-72 rounded-2xl" />
            <Skeleton className="h-72 rounded-2xl" />
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <h1 className="flex flex-wrap items-center gap-2 text-base font-bold text-foreground sm:text-lg">
                {change.apiId ? (
                  <Link href={`/api-catalog/${change.apiId}`} className="hover:text-primary hover:underline">
                    {change.apiName}
                  </Link>
                ) : (
                  change.apiName
                )}
                <Badge variant={change.kind === "DELETE" ? "destructive" : "secondary"}>{change.label}</Badge>
              </h1>
              <p className="text-sm text-muted-foreground">
                By {change.askedBy.name}, {when(change.askedAt)}
              </p>
            </div>
            <ChangeStatusBadge status={change.status} />
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-[1fr_360px]">
            <div className="min-w-0 space-y-4">
              <Card>
                <CardContent className="flex gap-3">
                  <Quote className="mt-0.5 size-5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Why</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-foreground">{change.reason ?? "No reason was given."}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-semibold">What changes</CardTitle>
                </CardHeader>
                <CardContent>
                  <ChangeView change={change} people={data.people} />
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              {data.canReview ? <ReviewPanel change={change} /> : <Outcome change={change} />}
              <Conversation change={change} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
