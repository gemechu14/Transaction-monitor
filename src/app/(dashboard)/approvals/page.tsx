"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { MethodBadge } from "@/components/integration/api-endpoint";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { API_SECURITY_LABELS } from "@/config/api-stages";
import { useApprovals, useReviewChange } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { sourceLabel } from "@/lib/source-label";
import { cn } from "@/lib/utils";
import type { ApiChange, ApiChangeStatus, ApiEndpoint, ApiSecurityStage } from "@/types/integration";

const dateTime = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Addis_Ababa" });
const when = (iso: string) => dateTime.format(new Date(iso));

const FIELD_LABELS: Record<string, string> = {
  name: "Name",
  version: "Version",
  context: "Path",
  domain: "Domain",
  company: "Company",
  securityStage: "Security",
  stage: "Stage",
  environment: "Environment",
  description: "Description",
  ownerId: "Owner",
  consumers: "Channels",
  docUrl: "Documentation link",
};

const STATUS: Record<ApiChangeStatus, { label: string; className: string }> = {
  PENDING: { label: "Waiting", className: "bg-status-pending/15 text-orange-strong dark:text-status-pending" },
  APPROVED: { label: "Approved", className: "bg-status-success/10 text-status-success" },
  REJECTED: { label: "Rejected", className: "bg-destructive/10 text-destructive" },
};

/** A stored value as a reviewer reads it. */
function show(field: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return field === "company" ? "Internal" : "—";
  if (field === "securityStage") return API_SECURITY_LABELS[value as ApiSecurityStage] ?? String(value);
  if (field === "consumers" && Array.isArray(value)) return value.length ? value.map((v) => sourceLabel(String(v))).join(", ") : "None";
  if (field === "ownerId") return "Another member";
  return String(value);
}

/** Field by field: what the member wants to change. */
function DetailsDiff({ change }: { change: ApiChange }) {
  if (!change.fields.length) return <p className="text-sm text-muted-foreground">Nothing would change.</p>;
  return (
    <dl className="divide-y divide-border rounded-lg border border-border text-sm">
      {change.fields.map((f) => (
        <div key={f} className="grid gap-1 px-3 py-2 sm:grid-cols-[140px_1fr_1fr] sm:gap-3">
          <dt className="text-muted-foreground">{FIELD_LABELS[f] ?? f}</dt>
          <dd className="text-muted-foreground line-through decoration-muted-foreground/50">{show(f, change.before[f])}</dd>
          <dd className="font-medium text-foreground">{show(f, change.after?.[f])}</dd>
        </div>
      ))}
    </dl>
  );
}

type Ep = Pick<ApiEndpoint, "method" | "path" | "summary">;

/** Endpoints added, changed and removed, and whether the purpose changed. */
function DocsDiff({ change }: { change: ApiChange }) {
  const before = (change.before.endpoints ?? []) as ApiEndpoint[];
  const after = (change.after?.endpoints ?? []) as ApiEndpoint[];
  const key = (e: Ep) => `${e.method} ${e.path}`;
  const old = new Map(before.map((e) => [key(e), e]));
  const next = new Map(after.map((e) => [key(e), e]));
  const rows: { tone: "add" | "edit" | "remove"; e: Ep }[] = [
    ...after.filter((e) => !old.has(key(e))).map((e) => ({ tone: "add" as const, e })),
    ...after.filter((e) => old.has(key(e)) && JSON.stringify(old.get(key(e))) !== JSON.stringify(e)).map((e) => ({ tone: "edit" as const, e })),
    ...before.filter((e) => !next.has(key(e))).map((e) => ({ tone: "remove" as const, e })),
  ];
  const purposeChanged = String(change.before.description ?? "").trim() !== String(change.after?.description ?? "").trim();
  const TONE = { add: "Added", edit: "Changed", remove: "Removed" } as const;

  return (
    <div className="space-y-2">
      {purposeChanged && (
        <p className="text-sm">
          <span className="text-muted-foreground">Purpose: </span>
          <span className="font-medium">{String(change.after?.description || "—")}</span>
        </p>
      )}
      <ul className="divide-y divide-border rounded-lg border border-border">
        {rows.map(({ tone, e }) => (
          <li key={`${tone} ${key(e)}`} className="flex min-w-0 items-center gap-2 px-3 py-2 text-sm">
            <Badge
              variant="secondary"
              className={cn(
                "w-20 justify-center",
                tone === "add" && "bg-status-success/10 text-status-success",
                tone === "edit" && "bg-status-pending/15 text-orange-strong",
                tone === "remove" && "bg-destructive/10 text-destructive",
              )}
            >
              {TONE[tone]}
            </Badge>
            <MethodBadge method={e.method} />
            <span className={cn("min-w-0 flex-1 truncate font-mono text-xs", tone === "remove" && "line-through")}>{e.path}</span>
            <span className="hidden truncate text-xs text-muted-foreground sm:block">{e.summary}</span>
          </li>
        ))}
        {!rows.length && <li className="px-3 py-2 text-sm text-muted-foreground">No endpoint changes.</li>}
      </ul>
    </div>
  );
}

function Review({ change }: { change: ApiChange }) {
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
    <div className="space-y-2 border-t border-border pt-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          aria-label="Note to the member"
          placeholder="Note to the member (needed to reject)"
          maxLength={500}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setError(null);
          }}
        />
        <div className="flex gap-2">
          <Button variant="outline" disabled={review.isPending} onClick={() => void decide("reject")}>
            <X data-icon="inline-start" />
            Reject
          </Button>
          <Button disabled={review.isPending} onClick={() => void decide("approve")}>
            {review.isPending ? <Loader2 className="animate-spin" /> : <Check data-icon="inline-start" />}
            Approve
          </Button>
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function ChangeCard({ change, canReview }: { change: ApiChange; canReview: boolean }) {
  const status = STATUS[change.status];
  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
              {change.apiId ? (
                <Link href={`/api-catalog/${change.apiId}`} className="text-primary hover:underline">
                  {change.apiName}
                </Link>
              ) : (
                change.apiName
              )}
              <Badge variant={change.kind === "DELETE" ? "destructive" : "secondary"}>{change.label}</Badge>
            </p>
            <p className="text-xs text-muted-foreground">
              Asked by {change.askedBy}, {when(change.askedAt)}
            </p>
          </div>
          <Badge variant="secondary" className={status.className}>
            {status.label}
          </Badge>
        </div>

        {change.kind === "DETAILS" && <DetailsDiff change={change} />}
        {change.kind === "DOCS" && <DocsDiff change={change} />}
        {change.kind === "DELETE" && (
          <p className="text-sm">
            Remove the API and its {((change.before.endpoints ?? []) as unknown[]).length} endpoints from the catalog.
          </p>
        )}

        {change.status !== "PENDING" && (
          <p className="text-xs text-muted-foreground">
            {status.label} by {change.reviewedBy ?? "the manager"}
            {change.reviewedAt && `, ${when(change.reviewedAt)}`}
            {change.reviewNote && `: ${change.reviewNote}`}
          </p>
        )}
        {canReview && change.status === "PENDING" && <Review change={change} />}
      </CardContent>
    </Card>
  );
}

/**
 * Members' edits and deletes of their APIs. The manager approves or rejects each one;
 * a member follows what happened to theirs.
 */
export default function ApprovalsPage() {
  const query = useApprovals();
  const data = query.data;
  const pending = data?.rows.filter((c) => c.status === "PENDING") ?? [];
  const reviewed = data?.rows.filter((c) => c.status !== "PENDING") ?? [];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-base font-bold text-foreground sm:text-lg">Approvals</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {data?.canReview
            ? "Members change APIs freely while they are in development. Their edits and deletes of live APIs wait here for you."
            : "Your edits and deletes of live APIs wait here for the manager. APIs in development change straight away."}
        </p>
      </div>

      {query.error && !data && (
        <QueryErrorAlert title="Approvals couldn't load" error={query.error} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
      )}

      {!data ? (
        !query.error && (
          <div className="space-y-3">
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-2xl" />
          </div>
        )
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Waiting ({pending.length})</h2>
            {pending.length ? (
              pending.map((c) => <ChangeCard key={c.id} change={c} canReview={data.canReview} />)
            ) : (
              <p className="text-sm text-muted-foreground">Nothing is waiting.</p>
            )}
          </section>
          {reviewed.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Reviewed in the last {data.reviewedDays} days
              </h2>
              {reviewed.map((c) => (
                <ChangeCard key={c.id} change={c} canReview={false} />
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
