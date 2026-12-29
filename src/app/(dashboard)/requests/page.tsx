"use client";

import { Suspense, useState } from "react";
import { AlarmClock, ClipboardList, Plus, ShieldAlert } from "lucide-react";
import { securityHold } from "@/config/api-stages";

import { DataTableClear, DataTableFilter, DataTableSearch } from "@/components/data-table/data-table";
import { EditRequestDialog, NewRequestDialog } from "@/components/integration/new-request-dialog";
import { PriorityWeightsPopover } from "@/components/integration/priority-weights-popover";
import { RequestSheet } from "@/components/integration/request-sheet";
import { RequestsTable } from "@/components/integration/requests-table";
import { FilterCards, type FilterCardItem } from "@/components/shared/filter-cards";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  REQUEST_GROUPS,
  REQUEST_STAGE_LABELS,
  REQUEST_STAGES,
  REQUEST_TYPE_LABELS,
  REQUEST_TYPES,
} from "@/config/request-stages";
import { useMe, useRequests, useSearchParamsState } from "@/hooks";
import { formatNumber } from "@/lib/format";
import type { RequestGroup, RequestStage } from "@/types/integration";

function listParam<T extends string>(value: string | null, allowed: readonly T[]): T[] {
  return (value ?? "").split(",").filter((v): v is T => (allowed as readonly string[]).includes(v));
}

const TYPE_ITEMS: Record<string, string> = {
  all: "All types",
  ...Object.fromEntries(REQUEST_TYPES.map((t) => [t, REQUEST_TYPE_LABELS[t]])),
};
const REQUESTER_ITEMS = { all: "Anyone", mine: "Logged by me" };

const sameStages = (a: RequestStage[], b: RequestStage[]) => a.length === b.length && a.every((s) => b.includes(s));

function RequestsBody() {
  const [params, update] = useSearchParamsState();
  const stage = listParam(params.get("stage"), REQUEST_STAGES);
  const type = listParam(params.get("type"), REQUEST_TYPES);
  const mine = params.get("mine") === "1";
  // "security=1": only requests held up by the security team.
  const onSecurity = params.get("security") === "1";
  const requests = useRequests({ stage, type, mine });
  // Directors follow the queue; the manager and the team log requests for the companies and teams asking.
  const role = useMe().data?.user.role;
  const canCreate = role !== "DIRECTOR";
  // Only the manager edits a request, and only before development starts.
  const canEdit = role === "ADMIN";
  const [search, setSearch] = useState("");

  const data = requests.data;
  const text = search.trim().toLowerCase();
  const heldBySecurity = (data?.rows ?? []).filter((r) => securityHold(r));
  const rows = (data?.rows ?? []).filter(
    (r) =>
      (!onSecurity || securityHold(r)) &&
      (!text ||
        [r.id, r.title, r.requesterOrg, r.requester.name, r.requester.email, r.owner?.name].join(" ").toLowerCase().includes(text)),
  );
  const activeGroup =
    (Object.keys(REQUEST_GROUPS) as RequestGroup[]).find((g) => sameStages(stage, REQUEST_GROUPS[g].stages)) ?? null;
  const cards: FilterCardItem<RequestGroup>[] = (Object.keys(REQUEST_GROUPS) as RequestGroup[]).map((g) => ({
    id: g,
    label: REQUEST_GROUPS[g].label,
    value: formatNumber(data?.counts[g] ?? 0),
    accentClassName: REQUEST_GROUPS[g].accent,
  }));
  // A progress card picks several stages at once; the dropdown names that group.
  const stageItems: Record<string, string> = {
    all: "All stages",
    ...(activeGroup ? { [REQUEST_GROUPS[activeGroup].stages.join(",")]: REQUEST_GROUPS[activeGroup].label } : {}),
    ...Object.fromEntries(REQUEST_STAGES.map((s) => [s, REQUEST_STAGE_LABELS[s]])),
  };
  if (stage.length && !(stage.join(",") in stageItems)) stageItems[stage.join(",")] = `${stage.length} stages`;
  const filtered = stage.length > 0 || type.length > 0 || mine || onSecurity || text !== "";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-base font-bold text-foreground sm:text-lg">
            Requests{" "}
            {data && <span className="text-primary tabular-nums">({formatNumber(data.rows.length)})</span>}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Everything other teams ask for, in one queue ranked by priority.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {data && <PriorityWeightsPopover weights={data.weights} />}
          {canCreate && (
            <Button onClick={() => update({ new: "1" })}>
              <Plus data-icon="inline-start" />
              New request
            </Button>
          )}
        </div>
      </div>

      {requests.error && !requests.data ? (
        <QueryErrorAlert
          title="Requests couldn't load"
          error={requests.error}
          isRetrying={requests.isFetching}
          onRetry={() => void requests.refetch()}
        />
      ) : (
        <>

      {heldBySecurity.length > 0 && !onSecurity && (
        <Alert className="border-status-pending/40">
          <ShieldAlert />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {formatNumber(heldBySecurity.length)} open {heldBySecurity.length === 1 ? "request is" : "requests are"} waiting on the
              security team: a meeting, the VPN form or the connection.
            </span>
            <Button variant="outline" size="sm" onClick={() => update({ security: "1" })}>
              Show them
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {!!data?.counts.slaBreached && (
        <Alert className="border-status-failed/30">
          <AlarmClock />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {formatNumber(data.counts.slaBreached)} {data.counts.slaBreached === 1 ? "request is" : "requests are"} past the triage time set in
              Settings.
            </span>
            <Button variant="outline" size="sm" onClick={() => update({ stage: "TRIAGE,REVIEW" })}>
              Show requests waiting for triage
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <FilterCards
        label="Filter by progress"
        items={cards}
        active={activeGroup}
        onChange={(g) => update({ stage: g ? REQUEST_GROUPS[g].stages.join(",") : null })}
        isLoading={requests.isPending}
        loadingCount={4}
      />

      <Card>
        <CardContent>
          <RequestsTable
            toolbar={
              <>
                <DataTableSearch
                  label="Search requests"
                  placeholder="Title, number or person"
                  value={search}
                  onChange={setSearch}
                />
                <DataTableFilter
                  label="Stage"
                  items={stageItems}
                  value={stage.length ? stage.join(",") : "all"}
                  onChange={(value) => update({ stage: value === "all" ? null : value })}
                />
                <DataTableFilter
                  label="Type"
                  items={TYPE_ITEMS}
                  value={type.length === 1 ? type[0] : "all"}
                  onChange={(value) => update({ type: value === "all" ? null : value })}
                />
                <DataTableFilter
                  label="Requester"
                  items={REQUESTER_ITEMS}
                  value={mine ? "mine" : "all"}
                  onChange={(value) => update({ mine: value === "mine" ? "1" : null })}
                />
                <DataTableClear
                  show={filtered}
                  onClear={() => {
                    setSearch("");
                    update({ stage: null, type: null, mine: null, security: null });
                  }}
                />
              </>
            }
            rows={rows}
            isLoading={requests.isPending}
            selectedId={params.get("open")}
            onOpen={(r) => update({ open: r.id })}
            onEdit={canEdit ? (r) => update({ edit: r.id }) : undefined}
            empty={
              <span className="flex flex-col items-center gap-1 py-6">
                <ClipboardList className="size-5 text-muted-foreground" />
                <span className="font-medium text-foreground">No requests here</span>
                <span className="text-sm text-muted-foreground">
                  Submit one and follow it from triage to release.
                </span>
              </span>
            }
          />
        </CardContent>
      </Card>

      <RequestSheet id={params.get("open")} onClose={() => update({ open: null })} />

      {canEdit && params.get("edit") && (
        <EditRequestDialog key={params.get("edit")} id={params.get("edit")!} onClose={() => update({ edit: null })} />
      )}
      {canCreate && params.get("new") === "1" && (
        <NewRequestDialog onClose={() => update({ new: null })} onCreated={(id) => update({ new: null, open: id })} />
      )}
        </>
      )}
    </div>
  );
}

export default function RequestsPage() {
  return (
    <Suspense>
      <RequestsBody />
    </Suspense>
  );
}
