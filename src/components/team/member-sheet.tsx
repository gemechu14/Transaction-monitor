"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2, UserRoundPen } from "lucide-react";
import { toast } from "sonner";

import { DetailFields, DetailSection, DetailSheet } from "@/components/shared/detail-sheet";
import { AwayBadge, ExperienceBadge, LoadBar, ManagerBadge, MemberAvatar } from "@/components/team/team-badges";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EXPERIENCE_HINTS, LOAD_LABELS, loadBand } from "@/config/team";
import { useDeactivateMember, useReactivateMember, useUpdateMember } from "@/hooks";
import { explainSaveError } from "@/lib/api/error-message";
import { addisDay, formatDateLabel } from "@/lib/date";
import { leaveFormSchema, reasonFormSchema } from "@/lib/validation/members";
import type { Leave, TeamMember } from "@/types/team";

const message = (err: unknown) => (explainSaveError(err));

function TagList({ tags }: { tags: string[] }) {
  return tags.length ? (
    <span className="flex flex-wrap gap-1">
      {tags.map((t) => (
        <Badge key={t} variant="secondary" className="font-normal">
          {t}
        </Badge>
      ))}
    </span>
  ) : (
    "—"
  );
}

/** Leave periods, with add and remove for the admin. Saving replaces the whole list. */
function LeaveEditor({ member, canManage }: { member: TeamMember; canManage: boolean }) {
  const update = useUpdateMember();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ type: "Annual leave", from: "", to: "" });
  const [error, setError] = useState<string | null>(null);

  async function save(leave: Leave[]) {
    try {
      await update.mutateAsync({ id: member.id, payload: { leave } });
      setError(null);
      return true;
    } catch (err) {
      setError(message(err));
      return false;
    }
  }

  async function add() {
    const check = leaveFormSchema.safeParse(draft);
    if (!check.success) {
      setError(check.error.issues[0].message);
      return;
    }
    if (await save([...member.leave, check.data])) close();
  }

  function close() {
    setAdding(false);
    setDraft({ type: "Annual leave", from: "", to: "" });
    setError(null);
  }

  return (
    <div className="space-y-3">
      {member.leave.length ? (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {member.leave.map((l, i) => (
            <li key={`${l.from}-${i}`} className="flex items-center gap-3 px-3 py-2 text-sm">
              <span className="min-w-0 flex-1">
                <span className="font-medium text-foreground">{l.type}</span>
                <span className="block text-xs text-muted-foreground">
                  {formatDateLabel(l.from)} to {formatDateLabel(l.to)}
                </span>
              </span>
              {canManage && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${l.type} from ${l.from}`}
                  disabled={update.isPending}
                  onClick={() => void save(member.leave.filter((_, j) => j !== i))}
                >
                  <Trash2 />
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No leave planned.</p>
      )}

      {canManage && !adding && (
        <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
          <Plus data-icon="inline-start" />
          Add leave
        </Button>
      )}
      {canManage && adding && (
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="leave-type" className="text-xs" required>
              Kind
            </Label>
            <Input id="leave-type" value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="leave-from" className="text-xs" required>
              From
            </Label>
            <Input id="leave-from" type="date" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="leave-to" className="text-xs" required>
              To
            </Label>
            <Input id="leave-to" type="date" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button variant="ghost" onClick={close} disabled={update.isPending}>
              Cancel
            </Button>
            <Button onClick={() => void add()} disabled={update.isPending}>
              Save leave
            </Button>
          </div>
        </div>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

/** Takes someone off the team (with a reason) or brings them back. */
function MembershipActions({ member }: { member: TeamMember }) {
  const deactivate = useDeactivateMember();
  const reactivate = useReactivateMember();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!member.active) {
    return (
      <Button
        variant="outline"
        disabled={reactivate.isPending}
        onClick={() =>
          reactivate.mutate(member.id, {
            onSuccess: () => toast.success(`${member.name} is back on the team`),
            onError: (err) => toast.error(message(err)),
          })
        }
      >
        {reactivate.isPending && <Loader2 data-icon="inline-start" className="animate-spin" />}
        Bring back to the team
      </Button>
    );
  }

  if (!asking) {
    return (
      <Button variant="outline" className="text-destructive" onClick={() => setAsking(true)}>
        Take off the team
      </Button>
    );
  }

  async function confirm() {
    const check = reasonFormSchema.safeParse(reason);
    if (!check.success) {
      setError(check.error.issues[0].message);
      return;
    }
    try {
      await deactivate.mutateAsync({ id: member.id, reason: check.data });
      toast.success(`${member.name} is off the team`);
      setAsking(false);
    } catch (err) {
      setError(message(err));
    }
  }

  return (
    <div className="w-full space-y-2">
      <Label htmlFor="deactivate-reason" className="text-xs" required>
        Why is {member.name} leaving the team? The requests they own must be handed over first.
      </Label>
      <Textarea id="deactivate-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={() => setAsking(false)}>
          Cancel
        </Button>
        <Button variant="destructive" disabled={deactivate.isPending} onClick={() => void confirm()}>
          {deactivate.isPending && <Loader2 data-icon="inline-start" className="animate-spin" />}
          Take off the team
        </Button>
      </div>
    </div>
  );
}

export function MemberSheet({
  member,
  canManage,
  onEdit,
  onClose,
}: {
  member: TeamMember | null;
  canManage: boolean;
  onEdit: (m: TeamMember) => void;
  onClose: () => void;
}) {
  if (!member) return null;
  const w = member.workload;

  return (
    <DetailSheet
      open
      onOpenChange={(open) => !open && onClose()}
      className="data-[side=right]:sm:max-w-lg"
      title={
        <span className="flex items-center gap-3">
          <MemberAvatar id={member.id} name={member.name} />
          {member.name}
        </span>
      }
      badge={<ExperienceBadge level={member.experience} />}
      description={`${member.jobTitle}, ${member.email}`}
      footer={
        canManage && (
          <div className="flex w-full flex-wrap justify-end gap-2">
            <MembershipActions member={member} />
            {member.active && (
              <Button onClick={() => onEdit(member)}>
                <UserRoundPen data-icon="inline-start" />
                Edit
              </Button>
            )}
          </div>
        )
      }
    >
      {(member.role === "ADMIN" || member.away) && (
        <div className="flex flex-wrap gap-2">
          {member.role === "ADMIN" && <ManagerBadge />}
          {member.away && <AwayBadge leave={member.away} />}
        </div>
      )}

      <DetailSection title="Next two weeks">
        {w ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <LoadBar load={w.load} />
              <span className="text-sm text-muted-foreground">{LOAD_LABELS[loadBand(w.load)]}</span>
            </div>
            <DetailFields
              fields={[
                { label: "Planned hours", value: `${w.planned} of ${w.capacity}` },
                { label: "Open projects", value: w.openTasks },
                { label: "Overdue", value: w.overdue },
                { label: "Blocked", value: w.blocked },
              ]}
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Not on the team, so no planned work.</p>
        )}
      </DetailSection>

      <DetailSection title="Experience">
        <p className="text-sm text-muted-foreground">{EXPERIENCE_HINTS[member.experience]}</p>
        <DetailFields
          fields={[
            { label: "Skills", value: <TagList tags={member.skills} />, wide: true },
            { label: "Business areas delivered", value: <TagList tags={member.domains} />, wide: true },
            { label: "Hours a week", value: member.weeklyHours },
            { label: "On the team since", value: formatDateLabel(member.joinedAt) },
            { label: "Last sign-in", value: member.lastLoginAt ? formatDateLabel(addisDay(member.lastLoginAt)) : "Never" },
            { label: "Sign-in", value: member.signInDisabled ? "Turned off" : "Allowed" },
          ]}
        />
      </DetailSection>

      <DetailSection title="Leave">
        <LeaveEditor member={member} canManage={canManage && member.active} />
      </DetailSection>
    </DetailSheet>
  );
}
