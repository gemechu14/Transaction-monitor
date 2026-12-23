"use client";

import { Suspense, useState } from "react";
import { AlarmClock, PhoneCall, Search, ShieldCheck, Siren } from "lucide-react";

import { IncidentSheet } from "@/components/incidents/incident-sheet";
import { IncidentsTable } from "@/components/incidents/incidents-table";
import { ReportIncidentDialog } from "@/components/incidents/report-incident-dialog";
import { FilterCards, type FilterCardItem } from "@/components/shared/filter-cards";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useIncidents, useSearchParamsState } from "@/hooks";
import { formatNumber } from "@/lib/format";
import type { Incident } from "@/types/incidents";

type Stage = "new" | "fixing" | "verifying" | "rootCause";

/** The cards count open incidents by what they wait for. */
const STAGES: Record<Stage, { label: string; accent: string; match: (i: Incident) => boolean }> = {
  new: { label: "Not acknowledged", accent: "bg-status-failed", match: (i) => i.state === "OPEN" },
  fixing: { label: "Being fixed", accent: "bg-status-pending", match: (i) => i.state === "ACKNOWLEDGED" || i.state === "FIXING" },
  verifying: { label: "Waiting for verification", accent: "bg-primary", match: (i) => i.state === "VERIFYING" },
  rootCause: { label: "Root cause to record", accent: "bg-status-reversed", match: (i) => i.state === "ROOT_CAUSE" },
};

function IncidentsBody() {
  const [params, update] = useSearchParamsState();
  const all = params.get("all") === "1";
  const incidents = useIncidents(all);
  const [search, setSearch] = useState("");

  const data = incidents.data;
  const stage = (Object.keys(STAGES) as Stage[]).find((s) => s === params.get("stage")) ?? null;
  const text = search.trim().toLowerCase();
  const rows = (data?.rows ?? []).filter(
    (i) =>
      (!stage || STAGES[stage].match(i)) &&
      (!text || [i.id, i.title, i.api?.name, i.partner, i.owner?.name, i.impact].join(" ").toLowerCase().includes(text)),
  );
  const open = (data?.rows ?? []).filter((i) => i.state !== "CLOSED");
  const cards: FilterCardItem<Stage>[] = (Object.keys(STAGES) as Stage[]).map((s) => ({
    id: s,
    label: STAGES[s].label,
    value: formatNumber(open.filter(STAGES[s].match).length),
    accentClassName: STAGES[s].accent,
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-base font-bold text-foreground sm:text-lg">
            Incidents {data && <span className="text-primary tabular-nums">({formatNumber(open.length)} open)</span>}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            What is broken, who owns it and how long it has been going on. SEV1 and SEV2 count as downtime.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {data && (
            <span className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground">
              <PhoneCall className="size-3.5" />
              {data.onCall ? (
                <>
                  On call: <span className="font-medium text-foreground">{data.onCall.name}</span>
                </>
              ) : (
                "Nobody on call this week"
              )}
            </span>
          )}
          {data?.canReport && (
            <Button onClick={() => update({ new: "1" })}>
              <Siren data-icon="inline-start" />
              Report incident
            </Button>
          )}
        </div>
      </div>

      {incidents.error && (
        <QueryErrorAlert
          title="Incidents couldn't load"
          error={incidents.error}
          isRetrying={incidents.isFetching}
          onRetry={() => void incidents.refetch()}
        />
      )}

      {!!data?.ackOverdue && (
        <Alert className="border-status-failed/30">
          <AlarmClock />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {formatNumber(data.ackOverdue)} {data.ackOverdue === 1 ? "incident has" : "incidents have"} not been acknowledged
              within the time set in Settings.
            </span>
            <Button variant="outline" size="sm" onClick={() => update({ stage: "new" })}>
              Show not acknowledged
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <FilterCards
        label="Filter incidents"
        items={cards}
        active={stage}
        onChange={(s) => update({ stage: s })}
        isLoading={incidents.isPending}
      />

      <Card>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <ToggleGroup
              variant="outline"
              aria-label="Which incidents"
              value={[all ? "all" : "open"]}
              onValueChange={(v) => v[0] && update({ all: v[0] === "all" ? "1" : null })}
            >
              <ToggleGroupItem value="open" className="aria-pressed:bg-primary-soft aria-pressed:text-primary-strong">
                Open
              </ToggleGroupItem>
              <ToggleGroupItem value="all" className="aria-pressed:bg-primary-soft aria-pressed:text-primary-strong">
                All
              </ToggleGroupItem>
            </ToggleGroup>
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search incidents"
                placeholder="Title, API, partner or owner"
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <IncidentsTable
            rows={rows}
            isLoading={incidents.isPending}
            onOpen={(i) => update({ open: i.id })}
            empty={
              <span className="flex flex-col items-center gap-1 py-6">
                <ShieldCheck className="size-5 text-status-success" />
                <span className="font-medium text-foreground">{all || stage || text ? "No incidents match" : "No open incidents"}</span>
                <span className="text-sm text-muted-foreground">
                  {all || stage || text ? "Try another filter." : "Everything is running."}
                </span>
              </span>
            }
          />
        </CardContent>
      </Card>

      <IncidentSheet id={params.get("open")} canNote={!!data?.canReport} onClose={() => update({ open: null })} />

      {data?.canReport && params.get("new") === "1" && (
        <ReportIncidentDialog lists={data} onClose={() => update({ new: null })} onReported={(id) => update({ new: null, open: id })} />
      )}
    </div>
  );
}

export default function IncidentsPage() {
  return (
    <Suspense>
      <IncidentsBody />
    </Suspense>
  );
}
