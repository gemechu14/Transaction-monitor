"use client";

import { useState } from "react";
import { Loader2, PhoneCall } from "lucide-react";
import { toast } from "sonner";

import { MemberAvatar } from "@/components/team/team-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSetOnCall } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { formatDateLabel, toISODate } from "@/lib/date";
import type { OnCallWeek, TeamMember } from "@/types/team";

/** Who answers outages and anomalies each week, and (for the admin) setting a week. */
export function OnCallCard({ weeks, members, canManage }: { weeks: OnCallWeek[]; members: TeamMember[]; canManage: boolean }) {
  const setOnCall = useSetOnCall();
  const [week, setWeek] = useState(toISODate(new Date()));
  const [memberId, setMemberId] = useState("");
  const active = members.filter((m) => m.active);

  function save() {
    if (!memberId) {
      toast.error("Choose who is on call");
      return;
    }
    setOnCall.mutate(
      { weekStart: week, memberId },
      {
        onSuccess: ({ weekStart }) => toast.success(`On call set for the week of ${formatDateLabel(weekStart)}`),
        onError: (err) => toast.error(err instanceof AuthApiError ? err.message : "Couldn't save the on-call week"),
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PhoneCall className="size-4 text-primary" />
          On call
        </CardTitle>
        <CardDescription>The person on call answers outages and anomalies that week.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {weeks.length ? (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {weeks.map((w) => (
              <li key={w.weekStart} className="flex items-center gap-3 px-3 py-2">
                <MemberAvatar id={w.memberId} name={w.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{w.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {formatDateLabel(w.weekStart)} to {formatDateLabel(w.weekEnd)}
                  </span>
                </span>
                {w.current && (
                  <Badge variant="secondary" className="bg-primary-soft text-primary-strong">
                    This week
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nobody is on call yet.</p>
        )}

        {canManage && (
          <div className="grid gap-2 sm:grid-cols-[auto_1fr_auto] sm:items-end">
            <div className="space-y-1">
              <Label htmlFor="on-call-week" className="text-xs">
                Week of
              </Label>
              <Input id="on-call-week" type="date" value={week} onChange={(e) => setWeek(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Member</Label>
              <Select value={memberId} onValueChange={(v) => setMemberId(String(v))}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a member">
                    {(v: string) => active.find((m) => m.id === v)?.name ?? "Choose a member"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {active.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={save} disabled={setOnCall.isPending}>
              {setOnCall.isPending && <Loader2 data-icon="inline-start" className="animate-spin" />}
              Set on call
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
