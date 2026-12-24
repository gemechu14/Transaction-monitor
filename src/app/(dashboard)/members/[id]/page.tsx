"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Blocks, ClipboardList, ClipboardPlus, Clock, UserRoundPen } from "lucide-react";

import { DataTable } from "@/components/data-table/data-table";
import type { DataTableColumn } from "@/components/data-table/data-table-utils";
import { ApiSecurityBadge, ApiStageBadge } from "@/components/integration/api-stage-badge";
import { OverdueBadge, RequestStageBadge } from "@/components/integration/request-badges";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { AssignRequestDialog } from "@/components/team/assign-request-dialog";
import { MemberDetails } from "@/components/team/member-details";
import { AwayBadge, ExperienceBadge, LoadBar, ManagerBadge, MemberAvatar } from "@/components/team/team-badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { API_STAGES } from "@/config/api-stages";
import { REQUEST_STAGES, REQUEST_TYPE_LABELS } from "@/config/request-stages";
import { LOAD_LABELS, loadBand } from "@/config/team";
import { useMe, useMember } from "@/hooks";
import { addisDay, formatAddisDate, formatDateLabel } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import type { CatalogApi } from "@/types/integration";
import type { MemberProject } from "@/types/team";

const isOpen = (p: MemberProject) => p.stage !== "CLOSED" && p.stage !== "REJECTED";

const PROJECT_COLUMNS: DataTableColumn<MemberProject>[] = [
  {
    key: "title",
    header: "Project",
    fixed: true,
    value: (p) => p.title,
    cell: (p) => (
      <div className="min-w-48">
        <p className="font-medium text-primary">{p.title}</p>
        <p className="text-xs text-muted-foreground">
          {p.id}, {REQUEST_TYPE_LABELS[p.type]}
        </p>
      </div>
    ),
  },
  {
    key: "from",
    header: "From",
    className: "whitespace-nowrap",
    value: (p) => p.requesterOrg ?? "",
    cell: (p) => p.requesterOrg ?? <span className="text-muted-foreground">Not set</span>,
  },
  {
    key: "apis",
    header: "APIs",
    className: "max-w-64",
    value: (p) => p.apis.length,
    cell: (p) =>
      p.apis.length ? (
        <span className="line-clamp-2">{p.apis.map((a) => a.name).join(", ")}</span>
      ) : (
        <span className="text-muted-foreground">None yet</span>
      ),
  },
  {
    key: "assigned",
    header: "Assigned",
    className: "whitespace-nowrap",
    value: (p) => p.assignedAt ?? "",
    cell: (p) => (p.assignedAt ? formatAddisDate(p.assignedAt) : <span className="text-muted-foreground">Not set</span>),
  },
  {
    key: "target",
    header: "Target",
    className: "whitespace-nowrap",
    value: (p) => p.targetDate ?? "",
    cell: (p) =>
      p.targetDate ? (
        <span className="inline-flex items-center gap-2">
          {formatDateLabel(p.targetDate)}
          {isOpen(p) && p.targetDate < addisDay(new Date().toISOString()) && <OverdueBadge />}
        </span>
      ) : (
        <span className="text-muted-foreground">Not set</span>
      ),
  },
  {
    key: "hours",
    header: "Estimate",
    align: "right",
    value: (p) => p.estimateHours,
    cell: (p) => (p.estimateHours ? `${formatNumber(p.estimateHours)} h` : "–"),
  },
  {
    key: "stage",
    header: "Status",
    value: (p) => REQUEST_STAGES.indexOf(p.stage),
    cell: (p) => <RequestStageBadge stage={p.stage} />,
  },
];

const API_COLUMNS: DataTableColumn<CatalogApi>[] = [
  {
    key: "name",
    header: "API",
    fixed: true,
    value: (api) => api.name,
    cell: (api) => (
      <div className="min-w-40">
        <p className="font-medium text-primary">
          {api.name} <span className="font-normal text-muted-foreground">{api.version}</span>
        </p>
        <p className="font-mono text-xs text-muted-foreground">{api.context}</p>
      </div>
    ),
  },
  {
    key: "company",
    header: "Company",
    className: "whitespace-nowrap",
    value: (api) => api.company ?? "",
    cell: (api) => api.company ?? <span className="text-muted-foreground">Internal</span>,
  },
  {
    key: "assigned",
    header: "Assigned",
    className: "whitespace-nowrap",
    value: (api) => api.assignedAt ?? "",
    cell: (api) => (api.assignedAt ? formatAddisDate(api.assignedAt) : <span className="text-muted-foreground">–</span>),
  },
  { key: "endpoints", header: "Endpoints", align: "right", value: (api) => api.endpoints.length, cell: (api) => api.endpoints.length },
  { key: "environment", header: "Environment", value: (api) => api.environment, cell: (api) => api.environment },
  { key: "security", header: "Security", value: (api) => api.securityStage, cell: (api) => <ApiSecurityBadge stage={api.securityStage} /> },
  {
    key: "stage",
    header: "Stage",
    value: (api) => API_STAGES.indexOf(api.stage),
    cell: (api) => <ApiStageBadge stage={api.stage} />,
  },
];

function Stat({ icon: Icon, label, value, hint }: { icon: typeof Clock; label: string; value: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <Card size="sm">
      <CardContent className="space-y-1">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Icon className="size-3.5" />
          {label}
        </p>
        <div className="text-lg font-bold text-foreground tabular-nums">{value}</div>
        {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  );
}

/** One team member: who they are, how busy they are, and every project and API they own with its status. */
export default function MemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const query = useMember(id);
  const me = useMe().data?.user;
  const canManage = me?.role === "ADMIN";
  const data = query.data;
  const member = data?.member;
  const w = member?.workload;
  const open = data?.projects.filter(isOpen) ?? [];
  const [assigning, setAssigning] = useState(false);
  // On your own page the empty messages talk to you.
  const isMe = !!me?.email && me.email.toLowerCase() === member?.email.toLowerCase();
  const whose = isMe ? "your" : `${member?.name}'s`;
  const who = isMe ? "You own" : `${member?.name} owns`;
  // The live APIs are what people ask about; the ones still being built are a click away.
  const [apiView, setApiView] = useState<"production" | "all">("production");
  const liveApis = data?.apis.filter((a) => a.stage === "Production") ?? [];
  const shownApis = apiView === "production" ? liveApis : (data?.apis ?? []);

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" className="-ml-2" nativeButton={false} render={<Link href="/members" />}>
        <ArrowLeft data-icon="inline-start" />
        Members
      </Button>

      {query.error && !data && (
        <QueryErrorAlert title="This member couldn't load" error={query.error} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
      )}

      {!member || !data ? (
        !query.error && (
          <div className="space-y-4">
            <Skeleton className="h-12 w-80" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        )
      ) : (
        <>
          <div className="flex items-start gap-3">
            <MemberAvatar id={member.id} name={member.name} />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-foreground sm:text-xl">
                  {member.name}
                  {isMe && <span className="font-normal text-muted-foreground"> (you)</span>}
                </h1>
                <ExperienceBadge level={member.experience} />
                {member.role === "ADMIN" && <ManagerBadge />}
                {member.away && <AwayBadge leave={member.away} />}
              </div>
              <p className="text-sm text-muted-foreground">
                {member.jobTitle}, {member.email}
                {!member.active && " (no longer on the team)"}
              </p>
            </div>
            {canManage && (
              <div className="ml-auto flex flex-wrap justify-end gap-2">
                {member.active && (
                  <Button onClick={() => setAssigning(true)}>
                    <ClipboardPlus data-icon="inline-start" />
                    Assign a request
                  </Button>
                )}
                <Button variant="outline" nativeButton={false} render={<Link href={`/members?open=${member.id}`} />}>
                  <UserRoundPen data-icon="inline-start" />
                  Manage
                </Button>
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Stat
              icon={Clock}
              label="Next two weeks"
              value={w ? `${formatNumber(w.planned)} of ${formatNumber(w.capacity)} h` : "–"}
              hint={
                w && (
                  <span className="flex items-center gap-2">
                    <LoadBar load={w.load} className="flex-1" />
                    {LOAD_LABELS[loadBand(w.load)]}
                  </span>
                )
              }
            />
            <Stat
              icon={ClipboardList}
              label="Projects"
              value={formatNumber(data.projects.length)}
              hint={`${formatNumber(open.length)} open, ${formatNumber(data.projects.length - open.length)} finished`}
            />
            <Stat
              icon={Blocks}
              label="APIs owned"
              value={formatNumber(data.apis.length)}
              hint={`${formatNumber(data.apis.filter((a) => a.stage === "Production").length)} in production`}
            />
          </div>

          <MemberDetails member={member} />

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Projects</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                label="Projects"
                columns={PROJECT_COLUMNS}
                rows={data.projects}
                rowKey={(p) => p.id}
                rowLabel={(p) => p.title}
                isLoading={false}
                empty={`${who} no projects yet.`}
                onRowClick={(p) => router.push(`/requests?open=${p.id}`)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-sm font-semibold">APIs</CardTitle>
              <ToggleGroup
                variant="outline"
                size="sm"
                aria-label="Which APIs"
                value={[apiView]}
                onValueChange={(value) => {
                  const next = value[0] as typeof apiView | undefined;
                  if (next) setApiView(next);
                }}
              >
                <ToggleGroupItem value="production">In production ({formatNumber(liveApis.length)})</ToggleGroupItem>
                <ToggleGroupItem value="all">Include in development ({formatNumber(data.apis.length)})</ToggleGroupItem>
              </ToggleGroup>
            </CardHeader>
            <CardContent>
              <DataTable
                label="APIs"
                columns={API_COLUMNS}
                rows={shownApis}
                rowKey={(api) => api.id}
                rowLabel={(api) => `${api.name} ${api.version}`}
                isLoading={false}
                empty={
                  apiView === "production" && data.apis.length
                    ? `None of ${whose} APIs is in production yet. Choose "Include in development" to see the ${formatNumber(data.apis.length)} being built.`
                    : `${who} no APIs yet.`
                }
                onRowClick={(api) => router.push(`/api-catalog/${api.id}`)}
              />
            </CardContent>
          </Card>
          {assigning && <AssignRequestDialog member={member} onClose={() => setAssigning(false)} />}
        </>
      )}
    </div>
  );
}
