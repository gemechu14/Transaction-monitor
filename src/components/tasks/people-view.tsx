"use client";

import { ExperienceBadge, LoadBar, MemberAvatar } from "@/components/team/team-badges";
import { TaskStatusBadge } from "@/components/tasks/task-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateLabel } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { BoardMember, Task } from "@/types/tasks";

/** One card per person: their two-week load and their open tasks, busiest first. */
export function PeopleView({ members, tasks, onOpen }: { members: BoardMember[]; tasks: Task[]; onOpen: (t: Task) => void }) {
  const open = tasks.filter((t) => t.status !== "DONE");
  const people = [...members].sort((a, b) => (b.load ?? Infinity) - (a.load ?? Infinity));

  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {people.map((m) => {
        const mine = open.filter((t) => t.people.some((p) => p.id === m.id));
        return (
          <Card key={m.id}>
            <CardHeader className="flex-row items-center gap-3">
              <MemberAvatar id={m.id} name={m.name} />
              <div className="min-w-0 flex-1">
                <CardTitle className="truncate">{m.name}</CardTitle>
                <p className="truncate text-xs text-muted-foreground">{m.jobTitle}</p>
              </div>
              <ExperienceBadge level={m.experience} />
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <LoadBar load={m.load ?? 0} />
                <span className="text-xs text-muted-foreground">
                  {m.planned ?? 0} of {m.capacity ?? 0} h
                </span>
              </div>
              {m.away && (
                <Badge variant="secondary">
                  {m.away.type} until {formatDateLabel(m.away.to)}
                </Badge>
              )}
              {mine.length ? (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {mine.map((t) => (
                    <li key={t.id}>
                      <Button
                        variant="ghost"
                        onClick={() => onOpen(t)}
                        className="h-auto w-full justify-between gap-2 rounded-none px-3 py-2 text-left font-normal whitespace-normal"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm text-foreground">{t.title}</span>
                          {t.dueDate && (
                            <span className={cn("text-xs text-muted-foreground", t.overdue && "text-destructive")}>
                              Due {formatDateLabel(t.dueDate)}
                            </span>
                          )}
                        </span>
                        <TaskStatusBadge status={t.status} />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No open tasks.</p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
