"use client";

import { Suspense, useState } from "react";
import { LayoutGrid, List, Plus, Upload } from "lucide-react";

import { DataTableClear, DataTableFilter, DataTableSearch } from "@/components/data-table/data-table";
import { ApiCatalogTable } from "@/components/integration/api-catalog-table";
import { ApiFormDialog } from "@/components/integration/api-form-dialog";
import { ApiImportDialog } from "@/components/integration/api-import-dialog";
import { ApiPipeline } from "@/components/integration/api-pipeline";
import { ApiSheet } from "@/components/integration/api-sheet";
import { ApiStageBadge } from "@/components/integration/api-stage-badge";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { API_STAGES } from "@/config/api-stages";
import { useApiCatalog, useMe, useRequests, useSearchParamsState } from "@/hooks";
import { formatNumber } from "@/lib/format";
import { sourceLabel } from "@/lib/source-label";
import { cn } from "@/lib/utils";
import type { ApiStage, CatalogApi } from "@/types/integration";

type View = "list" | "pipeline";

/** The company filter's value for APIs with no company. */
const INTERNAL = "internal";
const STAGE_ITEMS: Record<string, string> = { all: "All stages", ...Object.fromEntries(API_STAGES.map((s) => [s, s])) };

function ApiCatalogBody() {
  const [params, update] = useSearchParamsState();
  const catalog = useApiCatalog();
  const me = useMe();
  const role = me.data?.user.role;
  // The manager edits any API; a member adds their own and edits those, with the manager's approval once live.
  const isManager = role === "ADMIN";
  const canAdd = role === "ADMIN" || role === "USER";
  const canEditApi = (api: CatalogApi) => isManager || (role === "USER" && api.ownerId === me.data?.user.userId);
  // A member's own open projects, to put a new API under.
  const requests = useRequests({});
  const projects = (requests.data?.rows ?? [])
    .filter((r) => r.owner?.id === me.data?.user.userId && r.stage !== "CLOSED" && r.stage !== "REJECTED")
    .map((r) => ({ id: r.id, title: `${r.id}, ${r.title}` }));
  // null: closed; "new": adding; otherwise the API being edited.
  const [editing, setEditing] = useState<CatalogApi | "new" | null>(null);

  const [importing, setImporting] = useState(false);

  const apis = catalog.data?.apis ?? [];
  const text = (params.get("q") ?? "").trim().toLowerCase();
  const stageParam = params.get("stage") as ApiStage | null;
  const stage = stageParam && API_STAGES.includes(stageParam) ? stageParam : null;
  // "internal", or a company's name.
  const company = params.get("company");
  const view: View = params.get("view") === "pipeline" ? "pipeline" : "list";
  const allDomains = [...new Set(apis.map((api) => api.domain))].sort();
  const companies = [...new Set(apis.flatMap((api) => (api.company ? [api.company] : [])))].sort();

  const matches = apis.filter(
    (api) =>
      (!text ||
        [api.name, api.context, api.company, api.owner?.name, api.owner?.email, ...api.consumers.map(sourceLabel)]
          .join(" ")
          .toLowerCase()
          .includes(text)) &&
      (!company || (company === INTERNAL ? !api.company : api.company === company)),
  );
  // The pipeline already splits by stage, so the stage filter only narrows the list.
  const rows = view === "list" && stage ? matches.filter((api) => api.stage === stage) : matches;
  const open = apis.find((api) => api.id === params.get("open"));
  const filtered = !!(text || stage || company);

  const filters = (
    <>
      <DataTableSearch
        label="Search APIs"
        placeholder="Name, path, company, owner or app"
        value={params.get("q") ?? ""}
        onChange={(q) => update({ q })}
      />
      <DataTableFilter
        label="Company"
        className="w-44"
        items={{ all: "All companies", [INTERNAL]: "Internal", ...Object.fromEntries(companies.map((c) => [c, c])) }}
        value={company && (company === INTERNAL || companies.includes(company)) ? company : "all"}
        onChange={(value) => update({ company: value === "all" ? null : value })}
      />
      {view === "list" && (
        <DataTableFilter
          label="Stage"
          items={STAGE_ITEMS}
          value={stage ?? "all"}
          onChange={(value) => update({ stage: value === "all" ? null : value })}
        />
      )}
      <DataTableClear show={filtered} onClear={() => update({ q: null, stage: null, company: null })} />
    </>
  );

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
        <div className="flex flex-wrap gap-2">
          <ToggleGroup
            variant="outline"
            aria-label="View"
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
          {canAdd && (
            <>
              <Button variant="outline" disabled={!catalog.data} onClick={() => setImporting(true)}>
                <Upload data-icon="inline-start" />
                Import
              </Button>
              <Button onClick={() => setEditing("new")}>
                <Plus data-icon="inline-start" />
                Add API
              </Button>
            </>
          )}
        </div>
      </div>

      {catalog.error && !catalog.data ? (
        <QueryErrorAlert
          title="The catalog couldn't load"
          error={catalog.error}
          isRetrying={catalog.isFetching}
          onRetry={() => void catalog.refetch()}
        />
      ) : (
        <>

      <div role="group" aria-label="Filter by stage" className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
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

      {view === "pipeline" ? (
        <>
          <div className="flex flex-wrap items-center gap-2">{filters}</div>
          <ApiPipeline apis={rows} selectedId={open?.id ?? null} onOpen={(api) => update({ open: api.id })} />
        </>
      ) : (
        <Card>
          <CardContent>
          <ApiCatalogTable
            toolbar={filters}
            apis={rows}
            isLoading={catalog.isPending}
            selectedId={open?.id ?? null}
            canEdit={canEditApi}
            onOpen={(api) => update({ open: api.id })}
            onEdit={setEditing}
          />
          </CardContent>
        </Card>
      )}

      {!catalog.isPending && !apis.length && !catalog.error && (
        <p className="text-center text-sm text-muted-foreground">
          The catalog is empty.{canAdd ? " Use Add API to add the first one, or Import to add many." : ""}
        </p>
      )}

      <ApiSheet api={open} canEdit={!!open && canEditApi(open)} onEdit={setEditing} onClose={() => update({ open: null })} />

      {importing && catalog.data && (
        <ApiImportDialog catalog={catalog.data} isManager={isManager} onClose={() => setImporting(false)} />
      )}

      {editing && (
        <ApiFormDialog
          key={editing === "new" ? "new" : editing.id}
          api={editing === "new" ? null : editing}
          members={catalog.data?.members ?? []}
          domains={allDomains}
          ownOnly={!isManager}
          projects={isManager ? [] : projects}
          onClose={() => setEditing(null)}
          onSaved={(api) => {
            setEditing(null);
            update({ open: api.id });
          }}
        />
      )}
        </>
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
