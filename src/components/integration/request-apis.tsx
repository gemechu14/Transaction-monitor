"use client";

import Link from "next/link";
import { Loader2, X } from "lucide-react";

import { MethodBadge, fullPath } from "@/components/integration/api-endpoint";
import { ApiSecurityBadge, ApiStageBadge } from "@/components/integration/api-stage-badge";
import { DetailSection } from "@/components/shared/detail-sheet";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApiCatalog, useSetRequestApis } from "@/hooks";
import { formatNumber } from "@/lib/format";
import type { RequestDetailResponse } from "@/types/integration";
import { explainSaveError } from "@/lib/api/error-message";

const plural = (n: number, word: string) => `${formatNumber(n)} ${word}${n === 1 ? "" : "s"}`;

/** Picks a catalog API the request doesn't cover yet; choosing one adds it. */
function AddApi({ linked, onAdd, disabled }: { linked: Set<string>; onAdd: (id: string) => void; disabled: boolean }) {
  const catalog = useApiCatalog();
  const options = (catalog.data?.apis ?? []).filter((a) => !linked.has(a.id));
  const items = Object.fromEntries(options.map((a) => [a.id, `${a.name} ${a.version}`]));

  return (
    <Select items={items} value={null} onValueChange={(id) => id && onAdd(id as string)} disabled={disabled || !options.length}>
      <SelectTrigger className="w-full sm:w-72" aria-label="Add an API">
        <SelectValue placeholder={catalog.isPending ? "Loading the catalog…" : options.length ? "Add an API from the catalog" : "Every API is already added"} />
      </SelectTrigger>
      <SelectContent>
        {options.map((a) => (
          <SelectItem key={a.id} value={a.id}>
            {a.name} {a.version}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** The APIs a request (a project) covers, each with its endpoints. The owner or a manager adds and removes them. */
export function RequestApis({ detail }: { detail: RequestDetailResponse }) {
  const { request, canEditApis } = detail;
  const save = useSetRequestApis(request.id);
  const ids = request.apis.map((a) => a.id);
  // A change request must keep the API it changes.
  const keepOne = request.type === "CHANGE_API" && ids.length === 1;

  if (!request.apis.length && !canEditApis) return null;
  const endpoints = request.apis.reduce((n, a) => n + a.endpoints.length, 0);

  return (
    <DetailSection title={`APIs (${plural(request.apis.length, "API")}, ${plural(endpoints, "endpoint")})`}>
      {request.apis.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {request.type === "NEW_API" ? "Its first API is added to the catalog when it is assigned." : "No API added yet."}
        </p>
      )}
      <ul className="space-y-2.5">
        {request.apis.map((api) => (
          <li key={api.id} className="rounded-xl border border-border p-3">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <Link href={`/api-catalog/${api.id}`} className="inline-flex flex-wrap items-center gap-2 text-sm font-medium text-primary hover:underline">
                  {api.name} {api.version}
                  <ApiStageBadge stage={api.stage} />
                </Link>
                {api.securityStage !== "NOT_NEEDED" && (
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    Security{api.company && ` with ${api.company}`}
                    <ApiSecurityBadge stage={api.securityStage} />
                  </p>
                )}
                <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">{api.context}</p>
              </div>
              {canEditApis && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${api.name}`}
                  title={keepOne ? "A change request needs the API it changes" : `Remove ${api.name}`}
                  disabled={save.isPending || keepOne}
                  onClick={() => save.mutate(ids.filter((id) => id !== api.id))}
                >
                  <X />
                </Button>
              )}
            </div>
            {api.endpoints.length ? (
              <ul className="mt-2.5 space-y-1.5 border-t border-border pt-2.5">
                {api.endpoints.map((e) => (
                  <li key={`${e.method} ${e.path}`} className="flex min-w-0 items-center gap-2 text-sm">
                    <span className="w-16 shrink-0">
                      <MethodBadge method={e.method} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-mono text-xs">{fullPath(api, e)}</span>
                      <span className="block truncate text-xs text-muted-foreground">{e.summary}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">No endpoints documented yet.</p>
            )}
          </li>
        ))}
      </ul>
      {canEditApis && (
        <div className="flex items-center gap-2">
          <AddApi linked={new Set(ids)} onAdd={(id) => save.mutate([...ids, id])} disabled={save.isPending} />
          {save.isPending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        </div>
      )}
      {save.error && <p className="text-sm text-destructive">{explainSaveError(save.error)}</p>}
    </DetailSection>
  );
}
