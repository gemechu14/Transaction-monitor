"use client";

import Link from "next/link";
import { ExternalLink, FileCode2, Pencil } from "lucide-react";

import { MethodBadge, fullPath } from "@/components/integration/api-endpoint";
import { ApiSecurityBadge, ApiStageBadge } from "@/components/integration/api-stage-badge";
import { DetailFields, DetailSection, DetailSheet } from "@/components/shared/detail-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { API_STAGES } from "@/config/api-stages";
import { formatDateLabel } from "@/lib/date";
import { sourceLabel } from "@/lib/source-label";
import { cn } from "@/lib/utils";
import type { CatalogApi } from "@/types/integration";

/** The side panel for one API: its details, the apps that call it, and where it is in its lifecycle. */
export function ApiSheet({
  api,
  canEdit,
  onEdit,
  onClose,
}: {
  api: CatalogApi | undefined;
  canEdit: boolean;
  onEdit: (api: CatalogApi) => void;
  onClose: () => void;
}) {
  const at = api ? API_STAGES.indexOf(api.stage) : -1;
  return (
    <DetailSheet
      open={!!api}
      onOpenChange={(open) => !open && onClose()}
      title={api ? `${api.name} ${api.version}` : ""}
      badge={api && <ApiStageBadge stage={api.stage} />}
      description={api?.description || undefined}
      footer={
        api && (
          <>
            {canEdit && (
              <Button variant="outline" onClick={() => onEdit(api)}>
                <Pencil data-icon="inline-start" />
                Edit
              </Button>
            )}
            <Button nativeButton={false} render={<Link href={`/api-catalog/${api.id}`} />}>
              <FileCode2 data-icon="inline-start" />
              Endpoints and Postman
            </Button>
          </>
        )
      }
    >
      {api && (
        <>
          <DetailSection title="API">
            <DetailFields
              fields={[
                { label: "Path", value: <code className="font-mono text-[13px]">{api.context}</code>, wide: true },
                { label: "Version", value: api.version },
                { label: "Environment", value: api.environment },
                { label: "Company", value: api.company ?? "Internal" },
                { label: "Security", value: <ApiSecurityBadge stage={api.securityStage} /> },
                { label: "Domain", value: api.domain },
                { label: "Owner", value: api.owner?.name ?? "Not set" },
                { label: "Last change", value: formatDateLabel(api.updatedAt.slice(0, 10)) },
                {
                  label: "Documentation",
                  value: api.docUrl ? (
                    <a
                      href={api.docUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      Open <ExternalLink className="size-3" />
                    </a>
                  ) : (
                    "Not linked"
                  ),
                },
              ]}
            />
          </DetailSection>

          <DetailSection title={`Endpoints (${api.endpoints.length})`}>
            {api.endpoints.length ? (
              <ul className="space-y-1.5">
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
              <p className="text-sm text-muted-foreground">No endpoints documented yet.</p>
            )}
            <p className="text-xs text-muted-foreground">
              Open <span className="font-medium text-foreground">Endpoints and Postman</span> to see the headers and examples, or to
              correct an endpoint.
            </p>
          </DetailSection>

          <DetailSection title="Channels using it">
            {api.consumers.length ? (
              <div className="flex flex-wrap gap-2">
                {api.consumers.map((source) => (
                  <Badge key={source} variant="info">
                    {sourceLabel(source)}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No channel uses this API yet.</p>
            )}
          </DetailSection>

          <DetailSection title="Stage">
            <ol className="flex flex-wrap gap-1.5" aria-label="Lifecycle">
              {API_STAGES.map((stage, i) => (
                <li
                  key={stage}
                  aria-current={i === at ? "step" : undefined}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium",
                    i === at
                      ? "bg-primary text-primary-foreground"
                      : i < at
                        ? "bg-primary-soft text-primary"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {stage}
                </li>
              ))}
            </ol>
          </DetailSection>
        </>
      )}
    </DetailSheet>
  );
}
