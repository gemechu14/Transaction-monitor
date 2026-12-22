"use client";

import { Suspense, useState } from "react";
import { ScrollText, Search, Send } from "lucide-react";

import { DirectiveSheet } from "@/components/directives/directive-sheet";
import { DirectivesTable } from "@/components/directives/directives-table";
import { IssueDirectiveDialog } from "@/components/directives/issue-directive-dialog";
import { FilterCards, type FilterCardItem } from "@/components/shared/filter-cards";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { DIRECTIVE_STATE_ACCENTS, DIRECTIVE_STATE_LABELS } from "@/config/directives";
import { useDirectives, useMe, useSearchParamsState } from "@/hooks";
import { formatNumber } from "@/lib/format";
import type { DirectiveState } from "@/types/directives";

/** The cards: the four states that matter day to day. Cancelled ones show with "Show closed". */
const CARD_STATES: DirectiveState[] = ["SENT", "IN_PROGRESS", "REPORTED", "DONE"];
const CLOSED: DirectiveState[] = ["DONE", "CANCELLED"];

function DirectivesBody() {
  const [params, update] = useSearchParamsState();
  const directives = useDirectives();
  const me = useMe();
  const [search, setSearch] = useState("");

  const data = directives.data;
  const state = CARD_STATES.find((s) => s === params.get("state")) ?? null;
  const showClosed = params.get("closed") === "1";
  const text = search.trim().toLowerCase();
  const rows = (data?.rows ?? []).filter(
    (d) =>
      (state ? d.state === state : showClosed || !CLOSED.includes(d.state)) &&
      (!text || [d.id, d.title, d.detail, d.issuedBy.name].join(" ").toLowerCase().includes(text)),
  );
  const cards: FilterCardItem<DirectiveState>[] = CARD_STATES.map((s) => ({
    id: s,
    label: DIRECTIVE_STATE_LABELS[s],
    value: formatNumber(data?.counts[s] ?? 0),
    accentClassName: DIRECTIVE_STATE_ACCENTS[s],
  }));
  const isDirector = me.data?.user.role === "DIRECTOR";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-base font-bold text-foreground sm:text-lg">Directives</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Orders from directors to the integration manager, from sent to confirmed.
          </p>
        </div>
        {data?.canIssue && (
          <Button onClick={() => update({ new: "1" })}>
            <Send data-icon="inline-start" />
            Issue directive
          </Button>
        )}
      </div>

      {directives.error && (
        <QueryErrorAlert
          title="Directives couldn't load"
          error={directives.error}
          isRetrying={directives.isFetching}
          onRetry={() => void directives.refetch()}
        />
      )}

      <FilterCards
        label="Filter directives"
        items={cards}
        active={state}
        onChange={(s) => update({ state: s })}
        isLoading={directives.isPending}
      />

      <Card>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search directives"
                placeholder="Search directives"
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {!state && (
              <Label className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
                <Switch checked={showClosed} onCheckedChange={(on) => update({ closed: on ? "1" : null })} />
                Show done and cancelled
              </Label>
            )}
          </div>
          <DirectivesTable
            rows={rows}
            isLoading={directives.isPending}
            onOpen={(d) => update({ open: d.id })}
            empty={
              <span className="flex flex-col items-center gap-1 py-6">
                <ScrollText className="size-5 text-muted-foreground" />
                <span className="font-medium text-foreground">No directives here</span>
                <span className="text-sm text-muted-foreground">
                  {isDirector ? "Issue one when you need the team to deliver something." : "Nothing matches."}
                </span>
              </span>
            }
          />
        </CardContent>
      </Card>

      <DirectiveSheet id={params.get("open")} myId={me.data?.user.userId} onClose={() => update({ open: null })} />

      {data?.canIssue && params.get("new") === "1" && (
        <IssueDirectiveDialog onClose={() => update({ new: null })} onIssued={(id) => update({ new: null, open: id })} />
      )}
    </div>
  );
}

export default function DirectivesPage() {
  return (
    <Suspense>
      <DirectivesBody />
    </Suspense>
  );
}
