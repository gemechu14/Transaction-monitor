"use client";

import type { ReactNode } from "react";
import { Pencil, UserRound } from "lucide-react";

import { DataTable } from "@/components/data-table/data-table";
import type { DataTableColumn } from "@/components/data-table/data-table-utils";
import { AwayBadge, ExperienceBadge, LoadBar, ManagerBadge, MemberAvatar } from "@/components/team/team-badges";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS } from "@/config/roles";
import { EXPERIENCE_LEVELS } from "@/config/team";
import type { TeamMember } from "@/types/team";

const MAX_TAGS = 3;

function Tags({ tags }: { tags: string[] }) {
  if (!tags.length) return <span className="text-muted-foreground">–</span>;
  return (
    <span className="flex max-w-56 flex-wrap items-center gap-1">
      {tags.slice(0, MAX_TAGS).map((t) => (
        <Badge key={t} variant="secondary" className="font-normal">
          {t}
        </Badge>
      ))}
      {tags.length > MAX_TAGS && (
        <span className="text-xs text-muted-foreground" title={tags.slice(MAX_TAGS).join(", ")}>
          +{tags.length - MAX_TAGS}
        </span>
      )}
    </span>
  );
}

/** Where someone stands: overdue work and leave when there is any, otherwise active; inactive once off the team. */
function Status({ m }: { m: TeamMember }) {
  if (!m.active) {
    return (
      <Badge variant="secondary" className="gap-1.5">
        <span aria-hidden className="size-1.5 rounded-full bg-current" />
        Inactive
      </Badge>
    );
  }
  if (!m.workload?.overdue && !m.away) {
    return (
      <Badge variant="secondary" className="gap-1.5 bg-status-success/12 text-emerald-700 dark:text-status-success">
        <span aria-hidden className="size-1.5 rounded-full bg-current" />
        Active
      </Badge>
    );
  }
  return (
    <span className="flex flex-wrap gap-1">
      {!!m.workload?.overdue && (
        <Badge variant="destructive" className="border border-status-failed/30">
          {m.workload.overdue} overdue
        </Badge>
      )}
      {m.away && <AwayBadge leave={m.away} />}
    </span>
  );
}

/** Sorts people who need attention first and inactive ones last. */
function statusRank(m: TeamMember) {
  if (!m.active) return 3;
  if (m.workload?.overdue) return 0;
  return m.away ? 1 : 2;
}

const COLUMNS: DataTableColumn<TeamMember>[] = [
  {
    key: "member",
    header: "Member",
    fixed: true,
    value: (m) => m.name,
    cell: (m) => (
      <span className="flex min-w-52 items-center gap-3">
        <MemberAvatar id={m.id} name={m.name} />
        <span className="min-w-0">
          <span className="block truncate font-medium text-foreground">{m.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{m.jobTitle}</span>
        </span>
      </span>
    ),
  },
  {
    key: "role",
    header: "Role",
    value: (m) => ROLE_LABELS[m.role],
    cell: (m) => (m.role === "ADMIN" ? <ManagerBadge /> : <Badge variant="secondary">{ROLE_LABELS[m.role]}</Badge>),
  },
  {
    key: "experience",
    header: "Experience",
    value: (m) => EXPERIENCE_LEVELS.indexOf(m.experience),
    cell: (m) => <ExperienceBadge level={m.experience} />,
  },
  {
    key: "load",
    header: "Two-week load",
    value: (m) => m.workload?.load ?? Infinity,
    cell: (m) => (m.workload ? <LoadBar load={m.workload.load} /> : <span className="text-muted-foreground">–</span>),
  },
  {
    key: "hours",
    header: "Hours",
    align: "right",
    value: (m) => m.workload?.planned,
    cell: (m) => (m.workload ? `${m.workload.planned} of ${m.workload.capacity}` : "–"),
  },
  {
    key: "tasks",
    header: "Open projects",
    align: "right",
    value: (m) => m.workload?.openTasks,
    cell: (m) => m.workload?.openTasks ?? "–",
  },
  { key: "skills", header: "Skills", cell: (m) => <Tags tags={m.skills} /> },
  { key: "domains", header: "Business areas", hidden: true, cell: (m) => <Tags tags={m.domains} /> },
  { key: "status", header: "Status", value: statusRank, cell: (m) => <Status m={m} /> },
];

export function MembersTable({
  rows,
  isLoading,
  onOpen,
  onEdit,
  empty,
  toolbar,
}: {
  rows: TeamMember[];
  isLoading: boolean;
  onOpen: (m: TeamMember) => void;
  /** Left out for people who can't edit members. */
  onEdit?: (m: TeamMember) => void;
  empty: ReactNode;
  toolbar?: ReactNode;
}) {
  return (
    <DataTable
      label="Team members"
      columns={COLUMNS}
      rows={rows}
      rowKey={(m) => m.id}
      rowLabel={(m) => m.name}
      isLoading={isLoading}
      empty={empty}
      onRowClick={onOpen}
      rowClassName={(m) => (m.active ? undefined : "opacity-60")}
      toolbar={toolbar}
      rowActions={[
        { label: "Open", icon: UserRound, onSelect: onOpen },
        ...(onEdit ? [{ label: "Edit", icon: Pencil, onSelect: onEdit, hidden: (m: TeamMember) => !m.active }] : []),
      ]}
    />
  );
}
