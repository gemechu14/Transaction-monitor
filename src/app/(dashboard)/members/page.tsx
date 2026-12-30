"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Users } from "lucide-react";
import { toast } from "sonner";

import { DataTableClear, DataTableFilter, DataTableSearch } from "@/components/data-table/data-table";
import { FilterCards, type FilterCardItem } from "@/components/shared/filter-cards";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { MemberFormDialog } from "@/components/team/member-form-dialog";
import { MemberSheet } from "@/components/team/member-sheet";
import { MembersTable } from "@/components/team/members-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EXPERIENCE_LEVELS, EXPERIENCE_SHORT, loadBand } from "@/config/team";
import { useMe, useMembers, useSearchParamsState } from "@/hooks";
import { formatNumber } from "@/lib/format";
import type { TeamMember } from "@/types/team";

type Group = "free" | "busy" | "new" | "away";

const GROUPS: Record<Group, { label: string; accent: string; match: (m: TeamMember) => boolean }> = {
  free: { label: "Free this fortnight", accent: "bg-primary", match: (m) => loadBand(m.workload?.load ?? 0) === "free" },
  busy: {
    label: "Busy or overbooked",
    accent: "bg-status-pending",
    match: (m) => ["busy", "overbooked"].includes(loadBand(m.workload?.load ?? 0)),
  },
  new: { label: "New to WSO2", accent: "bg-status-reversed", match: (m) => m.experience === "NEW" },
  away: { label: "On leave now", accent: "bg-muted-foreground", match: (m) => !!m.away },
};

function MembersBody() {
  const [params, update] = useSearchParamsState();
  const router = useRouter();
  const members = useMembers();
  const me = useMe();
  const canManage = me.data?.user.role === "ADMIN";
  const [search, setSearch] = useState("");

  const data = members.data;
  const all = data?.rows ?? [];
  const active = all.filter((m) => m.active);
  const group = (Object.keys(GROUPS) as Group[]).find((g) => g === params.get("show")) ?? null;
  const text = search.trim().toLowerCase();
  const experience = (params.get("experience") ?? "").split(",").filter(Boolean);
  const rows = all.filter(
    (m) =>
      (!group || (m.active && GROUPS[group].match(m))) &&
      (!experience.length || experience.includes(m.experience)) &&
      (!text ||
        [m.name, m.email, m.jobTitle, m.experienceLabel, ...m.skills, ...m.domains].join(" ").toLowerCase().includes(text)),
  );
  const cards: FilterCardItem<Group>[] = (Object.keys(GROUPS) as Group[]).map((g) => ({
    id: g,
    label: GROUPS[g].label,
    value: formatNumber(active.filter(GROUPS[g].match).length),
    accentClassName: GROUPS[g].accent,
  }));

  const openId = params.get("open");
  const editId = params.get("edit");
  const open = all.find((m) => m.id === openId) ?? null;
  const editing = all.find((m) => m.id === editId);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-base font-bold text-foreground sm:text-lg">
            Members {data && <span className="text-primary tabular-nums">({formatNumber(active.length)})</span>}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">The integration team: people, experience and workload.</p>
        </div>
        {canManage && (
          <Button onClick={() => update({ new: "1" })}>
            <UserPlus data-icon="inline-start" />
            Add member
          </Button>
        )}
      </div>

      {members.error && !members.data ? (
        <QueryErrorAlert
          title="Members couldn't load"
          error={members.error}
          isRetrying={members.isFetching}
          onRetry={() => void members.refetch()}
        />
      ) : (
        <>

      <FilterCards
        label="Filter members"
        items={cards}
        active={group}
        onChange={(g) => update({ show: g })}
        isLoading={members.isPending}
      />

      <Card className="min-w-0">
        <CardContent>
          <MembersTable
            toolbar={
              <>
                <DataTableSearch
                  label="Search members"
                  placeholder="Name, role, skill or business area"
                  value={search}
                  onChange={setSearch}
                />
                <DataTableFilter
                  label="Experience"
                  items={{ all: "All experience", ...Object.fromEntries(EXPERIENCE_LEVELS.map((e) => [e, EXPERIENCE_SHORT[e]])) }}
                  value={experience.length === 1 ? experience[0] : "all"}
                  onChange={(value) => update({ experience: value === "all" ? null : value })}
                />
                <DataTableClear
                  show={!!text || experience.length > 0}
                  onClear={() => {
                    setSearch("");
                    update({ experience: null });
                  }}
                />
              </>
            }
            rows={rows}
            isLoading={members.isPending}
            onOpen={(m) => router.push(`/members/${m.id}`)}
            onEdit={canManage ? (m) => update({ edit: m.id }) : undefined}
            empty={
              <span className="flex flex-col items-center gap-1 py-6">
                <Users className="size-5 text-muted-foreground" />
                <span className="font-medium text-foreground">No members here</span>
                <span className="text-sm text-muted-foreground">
                  {canManage ? "Add the team so work can be planned and suggested." : "Nobody matches."}
                </span>
              </span>
            }
          />
        </CardContent>
      </Card>

      <MemberSheet
        member={open}
        canManage={canManage}
        onEdit={(m) => update({ edit: m.id })}
        onClose={() => update({ open: null })}
      />

      {canManage && params.get("new") === "1" && (
        <MemberFormDialog
          notOnTeam={data?.notOnTeam}
          onClose={() => update({ new: null })}
          onSaved={() => {
            update({ new: null });
            toast.success("Member added");
          }}
        />
      )}
      {canManage && editing && (
        <MemberFormDialog member={editing} onClose={() => update({ edit: null })} onSaved={() => update({ edit: null })} />
      )}
        </>
      )}
    </div>
  );
}

export default function MembersPage() {
  return (
    <Suspense>
      <MembersBody />
    </Suspense>
  );
}
