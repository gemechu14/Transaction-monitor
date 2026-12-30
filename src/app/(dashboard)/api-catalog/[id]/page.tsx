"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock, Download, ExternalLink, FileCode2, Mail, Pencil, Trash2 } from "lucide-react";

import { ChangeStatusBadge } from "@/components/integration/api-change-view";
import { ApiDocsDialog } from "@/components/integration/api-docs-dialog";
import { DeleteApiDialog } from "@/components/integration/delete-api-dialog";
import { hasRegister, RegisterDialog, RegisterSummary } from "@/components/integration/api-register";
import { hasSecurity, SecuritySummary } from "@/components/integration/api-security";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { EndpointCard } from "@/components/integration/api-endpoint";
import { ApiStageBadge } from "@/components/integration/api-stage-badge";
import { RequestStageBadge } from "@/components/integration/request-badges";
import { DetailFields, DetailSection } from "@/components/shared/detail-sheet";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { REQUEST_TYPE_LABELS } from "@/config/request-stages";
import { useApi } from "@/hooks";
import { addisDay, formatAddisDate, formatDateLabel } from "@/lib/date";
import { downloadPostman } from "@/lib/postman";
import { sourceLabel } from "@/lib/source-label";

/**
 * One API: why it exists, who owns it, how to call each endpoint, and the requests
 * behind it. Exports a Postman collection so the next team reuses it as it is.
 */
export default function ApiDetailPage() {
  const { id } = useParams<{ id: string }>();
  const query = useApi(id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [registering, setRegistering] = useState(false);
  const api = query.data?.api;
  const canEditDocs = !!query.data?.canEditDocs;
  const needsApproval = !!query.data?.changesNeedApproval;
  const pending = query.data?.pendingChange;

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" className="-ml-2" nativeButton={false} render={<Link href="/api-catalog" />}>
        <ArrowLeft data-icon="inline-start" />
        API catalog
      </Button>

      {query.error && !api && (
        <QueryErrorAlert title="This API couldn't load" error={query.error} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
      )}

      {!api ? (
        !query.error && (
          <div className="space-y-4">
            <Skeleton className="h-10 w-80" />
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        )
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-foreground sm:text-xl">
                  {api.name} <span className="font-medium text-muted-foreground">{api.version}</span>
                </h1>
                <ApiStageBadge stage={api.stage} />
              </div>
              <code className="font-mono text-sm text-muted-foreground">
                {api.context}/{api.version}
              </code>
            </div>
            <div className="flex flex-wrap gap-2">
              {canEditDocs && (
                <Button variant="outline" onClick={() => setEditing(true)}>
                  <FileCode2 data-icon="inline-start" />
                  Edit docs
                </Button>
              )}
              {canEditDocs && (
                <Button variant="outline" disabled={!!pending} onClick={() => setDeleting(true)}>
                  <Trash2 data-icon="inline-start" />
                  Delete
                </Button>
              )}
              <Button
                disabled={!api.endpoints.length}
                title={api.endpoints.length ? undefined : "Add an endpoint first"}
                onClick={() => downloadPostman(api)}
              >
                <Download data-icon="inline-start" />
                Export to Postman
              </Button>
            </div>
          </div>

          {pending && (
            <Alert>
              <Clock />
              <AlertDescription>
                {pending.askedBy} asked to {pending.kind === "DELETE" ? "delete this API" : pending.kind === "DOCS" ? "change its endpoints" : "change its details"}
                , {formatDateLabel(addisDay(pending.askedAt))}. It waits for the manager&apos;s approval; until then the API stays as it is.{" "}
                <Link href={`/approvals/${pending.id}`} className="font-medium text-primary hover:underline">
                  Open the change
                </Link>
              </AlertDescription>
            </Alert>
          )}

          <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
            <div className="min-w-0 space-y-4">
              <Card>
                <CardContent className="space-y-2">
                  <h2 className="text-sm font-semibold text-foreground">Description</h2>
                  <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                    {api.description || "Not written yet. The owner can add why this API exists and who it is for."}
                  </p>
                </CardContent>
              </Card>

              <section className="space-y-3" aria-label="Endpoints">
                <h2 className="text-sm font-semibold text-foreground">
                  Endpoints <span className="font-normal text-muted-foreground">({api.endpoints.length})</span>
                </h2>
                {api.endpoints.length ? (
                  api.endpoints.map((e) => <EndpointCard key={`${e.method} ${e.path}`} api={api} endpoint={e} />)
                ) : (
                  <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                    No endpoints yet.
                    {canEditDocs && " Use Edit docs to add the method, path, headers and example bodies."}
                  </p>
                )}
              </section>
            </div>

            <div className="space-y-4">
              <Card>
                <CardContent className="space-y-5">
                  <DetailSection title="About">
                    <DetailFields
                      fields={[
                        {
                          label: "Owner",
                          value: api.owner ? (
                            <a href={`mailto:${api.owner.email}`} className="inline-flex items-center gap-1.5 text-primary hover:underline">
                              <Mail className="size-3.5" />
                              {api.owner.name}
                            </a>
                          ) : (
                            "Not set"
                          ),
                          wide: true,
                        },
                        { label: "Domain", value: api.domain },
                        { label: "Environment", value: api.environment },
                        {
                          label: "Added",
                          value: api.createdBy
                            ? `${formatDateLabel(addisDay(api.createdAt))} by ${api.createdBy.name}`
                            : formatDateLabel(addisDay(api.createdAt)),
                        },
                        { label: "Last change", value: formatDateLabel(addisDay(api.updatedAt)) },
                        {
                          label: "Documentation",
                          value: api.docUrl ? (
                            <a href={api.docUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                              Open <ExternalLink className="size-3" />
                            </a>
                          ) : null,
                        },
                      ]}
                    />
                  </DetailSection>

                  <DetailSection title="Security register">
                    {hasSecurity(api) ? (
                      <SecuritySummary api={api} />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Not filled in yet.{canEditDocs && " Use Edit to add the Business Owner, classifications and integration details."}
                      </p>
                    )}
                  </DetailSection>

                  <section className="space-y-3" aria-label="Register">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Register</h3>
                      {canEditDocs && (
                        <Button variant="ghost" size="xs" className="text-primary" disabled={!!pending} onClick={() => setRegistering(true)}>
                          <Pencil data-icon="inline-start" />
                          {hasRegister(api) ? "Edit" : "Add"}
                        </Button>
                      )}
                    </div>
                    {hasRegister(api) ? (
                      <RegisterSummary api={api} />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No ITSM ticket, VPN details, contract or review dates yet.
                        {canEditDocs && " Add them once the API is on its way to production."}
                      </p>
                    )}
                  </section>

                  <DetailSection title="Channels using it">
                    {api.consumers.length ? (
                      <div className="flex flex-wrap gap-2">
                        {api.consumers.map((s) => (
                          <Badge key={s} variant="info">
                            {sourceLabel(s)}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No channel uses it yet.</p>
                    )}
                  </DetailSection>

                  <DetailSection title="Requests">
                    {api.requests?.length ? (
                      <ul className="divide-y divide-border rounded-xl border border-border">
                        {api.requests.map((r) => (
                          <li key={r.id}>
                            <Link href={`/requests?open=${r.id}`} className="flex items-start justify-between gap-3 px-3 py-2.5 text-sm hover:bg-muted/60">
                              <span className="min-w-0">
                                <span className="block truncate font-medium text-foreground">{r.title}</span>
                                <span className="block truncate text-xs text-muted-foreground">
                                  {r.id}, {REQUEST_TYPE_LABELS[r.type]}
                                  {r.requesterOrg && `, ${r.requesterOrg}`}
                                </span>
                                {r.owner && (
                                  <span className="block truncate text-xs text-muted-foreground">
                                    {r.owner}
                                    {r.assignedAt && `, assigned ${formatAddisDate(r.assignedAt)}`}
                                  </span>
                                )}
                              </span>
                              <RequestStageBadge stage={r.stage} />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">No requests about it yet.</p>
                    )}
                  </DetailSection>
                  <DetailSection title="Change history">
                    {query.data?.history.length ? (
                      <ul className="divide-y divide-border rounded-xl border border-border">
                        {query.data.history.map((h) => (
                          <li key={h.id}>
                            <Link href={`/approvals/${h.id}`} className="block space-y-1 px-3 py-2.5 text-sm hover:bg-muted/60">
                              <span className="flex items-center justify-between gap-2">
                                <span className="font-medium text-foreground">{h.label}</span>
                                <ChangeStatusBadge status={h.status} />
                              </span>
                              {h.reason && <span className="line-clamp-2 block text-foreground-2">{h.reason}</span>}
                              <span className="block text-xs text-muted-foreground">
                                {h.by}, {formatDateLabel(addisDay(h.at))}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">No changes since it was added.</p>
                    )}
                  </DetailSection>
                </CardContent>
              </Card>
            </div>
          </div>

          {editing && <ApiDocsDialog api={api} onClose={() => setEditing(false)} />}
          {registering && <RegisterDialog api={api} needsApproval={needsApproval} onClose={() => setRegistering(false)} />}
          {deleting && <DeleteApiDialog api={api} needsApproval={needsApproval} onClose={() => setDeleting(false)} />}
        </>
      )}
    </div>
  );
}
