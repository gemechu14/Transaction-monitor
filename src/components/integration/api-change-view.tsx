import { ArrowRight } from "lucide-react";

import { MethodBadge } from "@/components/integration/api-endpoint";
import { Badge } from "@/components/ui/badge";
import { API_SECURITY_LABELS } from "@/config/api-stages";
import { formatFullDate } from "@/lib/date";
import { sourceLabel } from "@/lib/source-label";
import { cn } from "@/lib/utils";
import type { ApiChange, ApiChangeStatus, ApiEndpoint, ApiSecurityStage } from "@/types/integration";

/** Labels and colours for where a change stands. */
export const CHANGE_STATUS: Record<ApiChangeStatus, { label: string; className: string }> = {
  PENDING: { label: "Waiting", className: "bg-status-pending/15 text-orange-strong dark:text-status-pending" },
  APPROVED: { label: "Approved", className: "bg-status-success/10 text-status-success" },
  REJECTED: { label: "Rejected", className: "bg-destructive/10 text-destructive" },
  APPLIED: { label: "Applied", className: "bg-primary-soft text-primary" },
};

export function ChangeStatusBadge({ status }: { status: ApiChangeStatus }) {
  return (
    <Badge variant="secondary" className={CHANGE_STATUS[status].className}>
      {CHANGE_STATUS[status].label}
    </Badge>
  );
}

const FIELD_LABELS: Record<string, string> = {
  name: "Name",
  version: "Version",
  context: "Path",
  domain: "Domain",
  company: "Company",
  securityStage: "Security",
  stage: "Stage",
  environment: "Environment",
  description: "Description",
  ownerId: "Owner",
  consumers: "Channels",
  docUrl: "Documentation link",
  itsmTicket: "ITSM ticket",
  vpnDetails: "VPN details",
  contractExpiry: "Contract expiry",
  nextReview: "Next review",
  businessOwner: "Business Owner",
  hostingEnvironment: "Hosting environment",
  accessClassification: "Access classification",
  dataClassification: "Data classification",
  connectedSystems: "Integration details",
  operationalStatus: "Operational status",
};

export const fieldLabel = (field: string) => FIELD_LABELS[field] ?? field;

/** A stored value as a reviewer reads it. */
function show(field: string, value: unknown, people: Record<string, string>): string {
  if (value === null || value === undefined || value === "") return field === "company" ? "Internal" : "Not set";
  if (field === "securityStage") return API_SECURITY_LABELS[value as ApiSecurityStage] ?? String(value);
  if (field === "consumers" && Array.isArray(value)) return value.length ? value.map((v) => sourceLabel(String(v))).join(", ") : "None";
  if (field === "connectedSystems" && Array.isArray(value)) return value.length ? value.join(", ") : "None";
  if (field === "ownerId") return people[String(value)] ?? "Another member";
  if (field === "contractExpiry" || field === "nextReview") return formatFullDate(String(value));
  return String(value);
}

function SideHeads() {
  return (
    <div className="hidden grid-cols-[160px_1fr_24px_1fr] gap-3 border-b border-border bg-muted/50 px-4 py-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:grid">
      <span>Field</span>
      <span>Before</span>
      <span />
      <span>After</span>
    </div>
  );
}

/** Field by field: the value before and after. */
export function DetailsDiff({ change, people }: { change: ApiChange; people: Record<string, string> }) {
  if (!change.fields.length) return <p className="text-sm text-muted-foreground">Nothing changes.</p>;
  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <SideHeads />
      <dl className="divide-y divide-border text-sm">
        {change.fields.map((f) => (
          <div key={f} className="grid gap-1 px-4 py-3 sm:grid-cols-[160px_1fr_24px_1fr] sm:items-start sm:gap-3">
            <dt className="font-medium text-foreground-2">{fieldLabel(f)}</dt>
            <dd className="rounded-md bg-destructive/5 px-2 py-1 break-words text-muted-foreground line-through decoration-destructive/40">
              {show(f, change.before[f], people)}
            </dd>
            <ArrowRight className="mt-1.5 hidden size-4 text-muted-foreground sm:block" />
            <dd className="rounded-md bg-status-success/10 px-2 py-1 font-medium break-words text-foreground">
              {show(f, change.after?.[f], people)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

type Ep = Pick<ApiEndpoint, "method" | "path" | "summary">;
const key = (e: Ep) => `${e.method} ${e.path}`;

/** Endpoints added, changed and removed, each with its before and after, and the purpose if it changed. */
export function DocsDiff({ change }: { change: ApiChange }) {
  const before = (change.before.endpoints ?? []) as ApiEndpoint[];
  const after = (change.after?.endpoints ?? []) as ApiEndpoint[];
  const old = new Map(before.map((e) => [key(e), e]));
  const next = new Map(after.map((e) => [key(e), e]));
  const rows: { tone: "add" | "edit" | "remove"; was?: Ep; now?: Ep }[] = [
    ...after.filter((e) => !old.has(key(e))).map((e) => ({ tone: "add" as const, now: e })),
    ...after
      .filter((e) => old.has(key(e)) && JSON.stringify(old.get(key(e))) !== JSON.stringify(e))
      .map((e) => ({ tone: "edit" as const, was: old.get(key(e)), now: e })),
    ...before.filter((e) => !next.has(key(e))).map((e) => ({ tone: "remove" as const, was: e })),
  ];
  const purposeBefore = String(change.before.description ?? "").trim();
  const purposeAfter = String(change.after?.description ?? "").trim();
  const TONE = {
    add: { label: "Added", className: "bg-status-success/10 text-status-success" },
    edit: { label: "Changed", className: "bg-status-pending/15 text-orange-strong" },
    remove: { label: "Removed", className: "bg-destructive/10 text-destructive" },
  } as const;

  return (
    <div className="space-y-3">
      {purposeBefore !== purposeAfter && (
        <div className="overflow-hidden rounded-xl border border-border">
          <SideHeads />
          <div className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[160px_1fr_24px_1fr] sm:items-start sm:gap-3">
            <span className="font-medium text-foreground-2">Description</span>
            <span className="rounded-md bg-destructive/5 px-2 py-1 text-muted-foreground line-through decoration-destructive/40">
              {purposeBefore || "Not set"}
            </span>
            <ArrowRight className="mt-1.5 hidden size-4 text-muted-foreground sm:block" />
            <span className="rounded-md bg-status-success/10 px-2 py-1 font-medium">{purposeAfter || "Not set"}</span>
          </div>
        </div>
      )}
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
        {rows.map(({ tone, was, now }) => {
          const e = (now ?? was)!;
          return (
            <li key={`${tone} ${key(e)}`} className="space-y-2 px-4 py-3 text-sm">
              <div className="flex min-w-0 items-center gap-2">
                <Badge variant="secondary" className={cn("w-20 justify-center", TONE[tone].className)}>
                  {TONE[tone].label}
                </Badge>
                <MethodBadge method={e.method} />
                <span className={cn("min-w-0 truncate font-mono text-xs", tone === "remove" && "line-through")}>{e.path}</span>
              </div>
              {tone === "edit" && was && now ? (
                <div className="grid gap-1 sm:grid-cols-[1fr_24px_1fr] sm:items-start sm:gap-3">
                  <span className="rounded-md bg-destructive/5 px-2 py-1 text-muted-foreground line-through decoration-destructive/40">
                    {was.summary || "No summary"}
                  </span>
                  <ArrowRight className="mt-1.5 hidden size-4 text-muted-foreground sm:block" />
                  <span className="rounded-md bg-status-success/10 px-2 py-1 font-medium">{now.summary || "No summary"}</span>
                </div>
              ) : (
                <p className="text-muted-foreground">{e.summary}</p>
              )}
            </li>
          );
        })}
        {!rows.length && <li className="px-4 py-3 text-sm text-muted-foreground">No endpoint changes.</li>}
      </ul>
    </div>
  );
}

/** What a change does, for its kind. */
export function ChangeView({ change, people }: { change: ApiChange; people: Record<string, string> }) {
  if (change.kind === "DETAILS") return <DetailsDiff change={change} people={people} />;
  if (change.kind === "DOCS") return <DocsDiff change={change} />;
  const endpoints = ((change.before.endpoints ?? []) as unknown[]).length;
  return (
    <p className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
      Removes <span className="font-semibold">{change.apiName}</span> and its {endpoints} {endpoints === 1 ? "endpoint" : "endpoints"} from the
      catalog. Requests that covered it keep their history.
    </p>
  );
}
