"use client";

import { Suspense, useState } from "react";
import { LayoutGrid, List, Plus, Search, X } from "lucide-react";

import { ApiCatalogTable } from "@/components/integration/api-catalog-table";
import { ApiFormDialog } from "@/components/integration/api-form-dialog";
import { ApiPipeline } from "@/components/integration/api-pipeline";
import { ApiSheet } from "@/components/integration/api-sheet";
import { ApiStageBadge } from "@/components/integration/api-stage-badge";
import { DebouncedInput } from "@/components/shared/debounced-input";
import { FilterMenu } from "@/components/shared/filter-menu";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { API_STAGES } from "@/config/api-stages";
import { useApiCatalog, useMe, useSearchParamsState } from "@/hooks";
import { formatNumber } from "@/lib/format";
import { sourceLabel } from "@/lib/source-label";
import { cn } from "@/lib/utils";
import type { ApiStage, CatalogApi } from "@/types/integration";

type View = "list" | "pipeline";

function ApiCatalogBody() {
  const [params, update] = useSearchParamsState();
  const catalog = useApiCatalog();
  const me = useMe();
  const canEdit = me.data?.user.role === "ADMIN";
  // null: closed; "new": adding; otherwise the API being edited.
  const [editing, setEditing] = useState<CatalogApi | "new" | null>(null);

  const apis = catalog.data?.apis ?? [];
  const text = (params.get("q") ?? "").trim().toLowerCase();
  const stageParam = params.get("stage") as ApiStage | null;
  const stage = stageParam && API_STAGES.includes(stageParam) ? stageParam : null;
  const domains = (params.get("domain") ?? "").split(",").filter(Boolean);
  const view: View = params.get("view") === "pipeline" ? "pipeline" : "list";
  const allDomains = [...new Set(apis.map((api) => api.domain))].sort();

  const matches = apis.filter(
    (api) =>
      (!text ||
        [api.name, api.context, api.owner?.name, api.owner?.email, ...api.consumers.map(sourceLabel)]
          .join(" ")
          .toLowerCase()
          .includes(text)) &&
      (!domains.length || domains.includes(api.domain)),
  );
  // The pipeline already splits by stage, so the stage filter only narrows the list.
  const rows = view === "list" && stage ? matches.filter((api) => api.stage === stage) : matches;
  const open = apis.find((api) => api.id === params.get("open"));
  const filtered = !!(text || stage || domains.length);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-base font-bold text-foreground sm:text-lg">
            API catalog{" "}
            {catalog.data && <span className="text-primary tabular-nums">({formatNumber(apis.length)})</span>}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Every API the team owns, from request to retirement</p>
        </div>
        {canEdit && (
          <Button onClick={() => setEditing("new")}>
            <Plus data-icon="inline-start" />
            Add API
          </Button>
        )}
      </div>

      {catalog.error && (
        <QueryErrorAlert
          title="The catalog couldn't load"
          error={catalog.error}
          isRetrying={catalog.isFetching}
          onRetry={() => void catalog.refetch()}
        />
      )}

      <div role="group" aria-label="Filter by stage" className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {API_STAGES.map((s) => {
          const selected = s === stage;
          return catalog.isPending ? (
            <Skeleton key={s} className="h-[76px] rounded-xl" />
          ) : (
            <Button
              key={s}
              type="button"
              variant="outline"
              aria-pressed={selected}
              onClick={() => update({ stage: selected ? null : s })}
              className={cn(
                "h-auto flex-col items-start gap-1.5 rounded-xl bg-card px-4 py-3 hover:bg-card hover:shadow-sm dark:bg-card dark:hover:bg-card",
                selected && "border-primary ring-1 ring-primary dark:border-primary",
              )}
            >
              <span className="text-xl font-bold text-foreground tabular-nums">
                {formatNumber(apis.filter((api) => api.stage === s).length)}
              </span>
              <ApiStageBadge stage={s} />
            </Button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <DebouncedInput
            aria-label="Search APIs"
            placeholder="Name, path, owner or app"
            className="pl-9"
            value={params.get("q") ?? ""}
            onCommit={(q) => update({ q })}
          />
        </div>
        <FilterMenu
          label="Domain"
          options={allDomains.map((d) => ({ id: d, label: d }))}
          value={domains}
          onChange={(value) => update({ domain: value.join(",") })}
        />
        {filtered && (
          <Button variant="ghost" onClick={() => update({ q: null, stage: null, domain: null })}>
            <X data-icon="inline-start" />
            Clear filters
          </Button>
        )}
        <ToggleGroup
          variant="outline"
          aria-label="View"
          className="ml-auto"
          value={[view]}
          onValueChange={(value) => {
            const next = value[0] as View | undefined;
            if (next) update({ view: next === "list" ? null : next });
          }}
        >
          <ToggleGroupItem value="list">
            <List />
            List
          </ToggleGroupItem>
          <ToggleGroupItem value="pipeline">
            <LayoutGrid />
            Pipeline
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {view === "pipeline" ? (
        <ApiPipeline apis={rows} selectedId={open?.id ?? null} onOpen={(api) => update({ open: api.id })} />
      ) : (
        <Card>
          <CardContent>
          <ApiCatalogTable
            apis={rows}
            isLoading={catalog.isPending}
            selectedId={open?.id ?? null}
            canEdit={canEdit}
            onOpen={(api) => update({ open: api.id })}
            onEdit={setEditing}
          />
          </CardContent>
        </Card>
      )}

      {!catalog.isPending && !apis.length && !catalog.error && (
        <p className="text-center text-sm text-muted-foreground">
          The catalog is empty.{canEdit ? " Use Add API to add the first one." : ""}
        </p>
      )}

      <ApiSheet api={open} canEdit={canEdit} onEdit={setEditing} onClose={() => update({ open: null })} />

      {editing && (
        <ApiFormDialog
          key={editing === "new" ? "new" : editing.id}
          api={editing === "new" ? null : editing}
          members={catalog.data?.members ?? []}
          domains={allDomains}
          onClose={() => setEditing(null)}
          onSaved={(api) => {
            setEditing(null);
            update({ open: api.id });
          }}
        />
      )}
    </div>
  );
}

export default function ApiCatalogPage() {
  return (
    <Suspense>
      <ApiCatalogBody />
    </Suspense>
  );
}
