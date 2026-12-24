"use client";

import { Blocks, Pencil } from "lucide-react";

import { DataTable } from "@/components/data-table/data-table";
import type { DataTableColumn } from "@/components/data-table/data-table-utils";
import { ApiSecurityBadge, ApiStageBadge } from "@/components/integration/api-stage-badge";
import { API_SECURITY_STAGES, API_STAGES } from "@/config/api-stages";
import { formatAddisDate, formatDateLabel } from "@/lib/date";
import { sourceLabel } from "@/lib/source-label";
import type { CatalogApi } from "@/types/integration";

const COLUMNS: DataTableColumn<CatalogApi>[] = [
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
    key: "owner",
    header: "Owner",
    className: "whitespace-nowrap",
    value: (api) => api.owner?.name,
    cell: (api) => api.owner?.name ?? <span className="text-muted-foreground">Not set</span>,
  },
  {
    key: "assigned",
    header: "Assigned",
    className: "whitespace-nowrap",
    value: (api) => api.assignedAt ?? "",
    cell: (api) => (api.assignedAt ? formatAddisDate(api.assignedAt) : <span className="text-muted-foreground">–</span>),
  },
  {
    key: "consumers",
    header: "Channel",
    className: "max-w-64",
    value: (api) => api.consumers.length,
    cell: (api) =>
      api.consumers.length ? (
        <span className="line-clamp-2">
          {api.consumers.slice(0, 2).map(sourceLabel).join(", ")}
          {api.consumers.length > 2 && ` and ${api.consumers.length - 2} more`}
        </span>
      ) : (
        <span className="text-muted-foreground">None yet</span>
      ),
  },
  { key: "environment", header: "Environment", value: (api) => api.environment, cell: (api) => api.environment },
  {
    key: "security",
    header: "Security",
    value: (api) => API_SECURITY_STAGES.indexOf(api.securityStage),
    cell: (api) => <ApiSecurityBadge stage={api.securityStage} />,
  },
  {
    key: "stage",
    header: "Stage",
    value: (api) => API_STAGES.indexOf(api.stage),
    cell: (api) => <ApiStageBadge stage={api.stage} />,
  },
  { key: "domain", header: "Domain", hidden: true, value: (api) => api.domain, cell: (api) => api.domain },
  {
    key: "updated",
    header: "Last change",
    hidden: true,
    className: "whitespace-nowrap",
    value: (api) => api.updatedAt,
    cell: (api) => formatDateLabel(api.updatedAt.slice(0, 10)),
  },
];

/** The catalog as a sortable list. Clicking a row opens the API's panel. */
export function ApiCatalogTable({
  apis,
  isLoading,
  selectedId,
  canEdit,
  onOpen,
  onEdit,
  toolbar,
}: {
  apis: CatalogApi[];
  isLoading: boolean;
  selectedId: string | null;
  /** Whether the viewer may edit this API: the manager, or its owner. */
  canEdit: (api: CatalogApi) => boolean;
  onOpen: (api: CatalogApi) => void;
  onEdit: (api: CatalogApi) => void;
  toolbar?: React.ReactNode;
}) {
  return (
    <DataTable
      label="APIs"
      columns={COLUMNS}
      rows={apis}
      rowKey={(api) => api.id}
      rowLabel={(api) => `${api.name} ${api.version}`}
      isLoading={isLoading}
      empty="No API matches these filters."
      selectable
      toolbar={toolbar}
      onRowClick={onOpen}
      rowClassName={(api) => (api.id === selectedId ? "bg-muted" : undefined)}
      rowActions={[
        { label: "Open", icon: Blocks, onSelect: onOpen },
        { label: "Edit", icon: Pencil, onSelect: onEdit, hidden: (api: CatalogApi) => !canEdit(api) },
      ]}
    />
  );
}
