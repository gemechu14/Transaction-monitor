"use client";

import { Suspense, useState } from "react";
import { AlarmClock, ClipboardList, Plus, Search, X } from "lucide-react";

import { NewRequestDialog } from "@/components/integration/new-request-dialog";
import { PriorityWeightsPopover } from "@/components/integration/priority-weights-popover";
import { RequestSheet } from "@/components/integration/request-sheet";
import { RequestsTable } from "@/components/integration/requests-table";
import { FilterCards, type FilterCardItem } from "@/components/shared/filter-cards";
import { FilterMenu } from "@/components/shared/filter-menu";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  REQUEST_GROUPS,
  REQUEST_STAGE_LABELS,
  REQUEST_STAGES,
  REQUEST_TYPE_LABELS,
  REQUEST_TYPES,
} from "@/config/request-stages";
import { useRequests, useSearchParamsState } from "@/hooks";
import { formatNumber } from "@/lib/format";
import type { RequestGroup, RequestStage } from "@/types/integration";

function listParam<T extends string>(value: string | null, allowed: readonly T[]): T[] {
  return (value ?? "").split(",").filter((v): v is T => (allowed as readonly string[]).includes(v));
}

const sameStages = (a: RequestStage[], b: RequestStage[]) => a.length === b.length && a.every((s) => b.includes(s));

function RequestsBody() {
  const [params, update] = useSearchParamsState();
  const stage = listParam(params.get("stage"), REQUEST_STAGES);
  const type = listParam(params.get("type"), REQUEST_TYPES);
  const mine = params.get("mine") === "1";
  const requests = useRequests({ stage, type, mine });
  const [search, setSearch] = useState("");

  const data = requests.data;
  const text = search.trim().toLowerCase();
  const rows = (data?.rows ?? []).filter(
    (r) =>
      !text ||
      [r.id, r.title, r.requester.name, r.requester.email, r.owner?.name].join(" ").toLowerCase().includes(text),
  );
  const activeGroup =
    (Object.keys(REQUEST_GROUPS) as RequestGroup[]).find((g) => sameStages(stage, REQUEST_GROUPS[g].stages)) ?? null;
  const cards: FilterCardItem<RequestGroup>[] = (Object.keys(REQUEST_GROUPS) as RequestGroup[]).map((g) => ({
    id: g,
    label: REQUEST_GROUPS[g].label,
    value: formatNumber(data?.counts[g] ?? 0),
    accentClassName: REQUEST_GROUPS[g].accent,
  }));
  const filtered = stage.length > 0 || type.length > 0 || mine;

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
          <Button onClick={() => update({ new: "1" })}>
            <Plus data-icon="inline-start" />
            New request
          </Button>
        </div>
      </div>

      {requests.error && (
        <QueryErrorAlert
          title="Requests couldn't load"
          error={requests.error}
          isRetrying={requests.isFetching}
          onRetry={() => void requests.refetch()}
        />
      )}

      {!!data?.counts.slaBreached && (
        <Alert className="border-status-failed/30">
          <AlarmClock />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {formatNumber(data.counts.slaBreached)} {data.counts.slaBreached === 1 ? "request is" : "requests are"} past the triage or
              decision time set in Settings.
            </span>
            <Button variant="outline" size="sm" onClick={() => update({ stage: "TRIAGE,DECISION" })}>
              Show triage and decisions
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
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <FilterMenu
              label="Stage"
              options={REQUEST_STAGES.map((s) => ({ id: s, label: REQUEST_STAGE_LABELS[s] }))}
              value={stage}
              onChange={(value) => update({ stage: value.join(",") })}
            />
            <FilterMenu
              label="Type"
              options={REQUEST_TYPES.map((t) => ({ id: t, label: REQUEST_TYPE_LABELS[t] }))}
              value={type}
              onChange={(value) => update({ type: value.join(",") })}
            />
            <Button
              variant={mine ? "secondary" : "ghost"}
              aria-pressed={mine}
              onClick={() => update({ mine: mine ? null : "1" })}
            >
              Submitted by me
            </Button>
            {filtered && (
              <Button variant="ghost" onClick={() => update({ stage: null, type: null, mine: null })}>
                <X data-icon="inline-start" />
                Clear
              </Button>
            )}
            <div className="relative w-full sm:ml-auto sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search requests"
                placeholder="Title, number or person"
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <RequestsTable
            rows={rows}
            isLoading={requests.isPending}
            selectedId={params.get("open")}
            onOpen={(r) => update({ open: r.id })}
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

      {params.get("new") === "1" && (
        <NewRequestDialog onClose={() => update({ new: null })} onCreated={(id) => update({ new: null, open: id })} />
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
