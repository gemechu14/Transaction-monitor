"use client";

import { Suspense, useState } from "react";
import { Search, UserPlus, Users } from "lucide-react";

import { FilterCards, type FilterCardItem } from "@/components/shared/filter-cards";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { MemberFormDialog } from "@/components/team/member-form-dialog";
import { MemberSheet } from "@/components/team/member-sheet";
import { MembersTable } from "@/components/team/members-table";
import { OnCallCard } from "@/components/team/on-call-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { loadBand } from "@/config/team";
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
  const members = useMembers();
  const me = useMe();
  const canManage = me.data?.user.role === "ADMIN";
  const [search, setSearch] = useState("");

  const data = members.data;
  const all = data?.rows ?? [];
  const active = all.filter((m) => m.active);
  const group = (Object.keys(GROUPS) as Group[]).find((g) => g === params.get("show")) ?? null;
  const text = search.trim().toLowerCase();
  const rows = all.filter(
    (m) =>
      (!group || (m.active && GROUPS[group].match(m))) &&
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
          <p className="mt-1 text-sm text-muted-foreground">People, experience, workload and who is on call.</p>
        </div>
        {canManage && (
          <Button onClick={() => update({ new: "1" })}>
            <UserPlus data-icon="inline-start" />
            Register member
          </Button>
        )}
      </div>

      {members.error && (
        <QueryErrorAlert
          title="Members couldn't load"
          error={members.error}
          isRetrying={members.isFetching}
          onRetry={() => void members.refetch()}
        />
      )}

      <FilterCards
        label="Filter members"
        items={cards}
        active={group}
        onChange={(g) => update({ show: g })}
        isLoading={members.isPending}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="min-w-0">
          <CardContent className="space-y-3">
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search members"
                placeholder="Name, role, skill or business area"
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <MembersTable
              rows={rows}
              isLoading={members.isPending}
              onOpen={(m) => update({ open: m.id })}
              empty={
                <span className="flex flex-col items-center gap-1 py-6">
                  <Users className="size-5 text-muted-foreground" />
                  <span className="font-medium text-foreground">No members here</span>
                  <span className="text-sm text-muted-foreground">
                    {canManage ? "Register the team so work can be planned and suggested." : "Nobody matches."}
                  </span>
                </span>
              }
            />
          </CardContent>
        </Card>
        {data && <OnCallCard weeks={data.onCall} members={all} canManage={canManage} />}
      </div>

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
          onSaved={(id) => update({ new: null, open: id })}
        />
      )}
      {canManage && editing && (
        <MemberFormDialog member={editing} onClose={() => update({ edit: null })} onSaved={() => update({ edit: null })} />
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
