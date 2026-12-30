"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare } from "lucide-react";

import { DataTable, DataTableClear, DataTableFilter, DataTableSearch } from "@/components/data-table/data-table";
import type { DataTableColumn } from "@/components/data-table/data-table-utils";
import { ChangeStatusBadge, fieldLabel } from "@/components/integration/api-change-view";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useApprovals, useSearchParamsState } from "@/hooks";
import { formatNumber } from "@/lib/format";
import type { ApiChangeRow, ApiChangeStatus } from "@/types/integration";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Addis_Ababa",
});

const STATUS_ITEMS: Record<"all" | ApiChangeStatus, string> = {
  all: "All statuses",
  PENDING: "Waiting",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  APPLIED: "Applied",
};

/** "Account balance v1.0" as its name and version, so it reads like the catalog. */
function splitName(apiName: string): { name: string; version: string | null } {
  const match = /^(.*\S)\s+(v\d[\w.-]*)$/i.exec(apiName);
  return match ? { name: match[1], version: match[2] } : { name: apiName, version: null };
}

/** What a change touches, in a few words. */
function touches(c: ApiChangeRow): string {
  if (c.kind === "DELETE") return "The whole API";
  if (c.kind === "DOCS") return "Description and endpoints";
  return c.fields.map(fieldLabel).join(", ") || "Nothing";
}

const COLUMNS: DataTableColumn<ApiChangeRow>[] = [
  {
    key: "api",
    header: "API",
    fixed: true,
    value: (c) => c.apiName,
    cell: (c) => {
      const { name, version } = splitName(c.apiName);
      return (
        <div className="min-w-40">
          <p className="font-medium text-primary">
            {name} {version && <span className="font-normal text-muted-foreground">{version}</span>}
          </p>
          <p className="text-xs text-muted-foreground">{touches(c)}</p>
        </div>
      );
    },
  },
  {
    key: "change",
    header: "Change",
    value: (c) => c.label,
    cell: (c) => <Badge variant={c.kind === "DELETE" ? "destructive" : "secondary"}>{c.label}</Badge>,
  },
  {
    key: "reason",
    header: "Why",
    className: "max-w-80",
    cell: (c) => (
      <div className="flex min-w-0 items-center gap-2">
        <span className="truncate text-foreground-2">{c.reason ?? "No reason given"}</span>
        {c.comments > 0 && (
          <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground" aria-label={`${c.comments} comments`}>
            <MessageSquare className="size-3.5" />
            {c.comments}
          </span>
        )}
      </div>
    ),
  },
  { key: "by", header: "By", value: (c) => c.askedBy, cell: (c) => c.askedBy },
  {
    key: "at",
    header: "When",
    value: (c) => c.askedAt,
    cell: (c) => <span className="whitespace-nowrap tabular-nums">{dateTime.format(new Date(c.askedAt))}</span>,
  },
  {
    key: "status",
    header: "Status",
    value: (c) => (c.status === "PENDING" ? 0 : 1),
    cell: (c) => <ChangeStatusBadge status={c.status} />,
  },
];

function ApprovalsBody() {
  const router = useRouter();
  const [params, update] = useSearchParamsState();
  const query = useApprovals();
  const data = query.data;

  const text = (params.get("q") ?? "").trim().toLowerCase();
  const statusParam = params.get("status");
  const status = statusParam && statusParam in STATUS_ITEMS ? (statusParam as ApiChangeStatus) : null;
  const rows = (data?.rows ?? []).filter(
    (c) =>
      (!status || c.status === status) &&
      (!text || `${c.apiName} ${c.askedBy} ${c.reason ?? ""} ${c.label}`.toLowerCase().includes(text)),
  );
  const waiting = data?.rows.filter((c) => c.status === "PENDING").length ?? 0;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-base font-bold text-foreground sm:text-lg">
          Approvals {waiting > 0 && <span className="text-primary tabular-nums">({formatNumber(waiting)} waiting)</span>}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {data?.canReview
            ? "Every change to an API, with the reason. Changes to live APIs wait for you; open one to compare, comment and decide."
            : "Your changes to APIs and their reasons. Changes to live APIs wait for the manager; open one to follow it."}
        </p>
      </div>

      {query.error && !data ? (
        <QueryErrorAlert title="Approvals couldn't load" error={query.error} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
      ) : (
        <Card>
          <CardContent>
            <DataTable
              label="Changes to APIs"
              columns={COLUMNS}
              rows={rows}
              rowKey={(c) => c.id}
              rowLabel={(c) => `${c.label} on ${c.apiName}`}
              isLoading={query.isPending}
              defaultSort={{ key: "status", direction: "asc" }}
              empty={status || text ? "No changes match." : `No changes in the last ${data?.recentDays ?? 30} days.`}
              onRowClick={(c) => router.push(`/approvals/${c.id}`)}
              toolbar={
                <>
                  <DataTableSearch
                    label="Search changes"
                    placeholder="API, person or reason"
                    value={params.get("q") ?? ""}
                    onChange={(q) => update({ q })}
                  />
                  <DataTableFilter
                    label="Status"
                    items={STATUS_ITEMS}
                    value={status ?? "all"}
                    onChange={(value) => update({ status: value === "all" ? null : value })}
                  />
                  <DataTableClear show={!!(status || text)} onClear={() => update({ q: null, status: null })} />
                </>
              }
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/** Every change to an API with its reason. Each row opens the change to compare, comment and decide. */
export default function ApprovalsPage() {
  return (
    <Suspense>
      <ApprovalsBody />
    </Suspense>
  );
}
