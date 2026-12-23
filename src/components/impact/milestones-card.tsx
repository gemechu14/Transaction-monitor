"use client";

import { useState } from "react";
import { Flag, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { MilestoneDialog } from "@/components/impact/milestone-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { MILESTONE_LABELS, MILESTONE_STYLES } from "@/config/impact";
import { useDeleteMilestone } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { formatDateLabel } from "@/lib/date";
import type { Milestone } from "@/types/impact";

/** Every milestone, newest first; not limited to the chosen range, so the story stays whole. */
export function MilestonesCard({
  milestones,
  canAdd,
  isLoading,
}: {
  milestones?: Milestone[];
  canAdd: boolean;
  isLoading: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const remove = useDeleteMilestone();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Milestones</CardTitle>
        {canAdd && (
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
              <Plus data-icon="inline-start" />
              Add milestone
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {isLoading || !milestones ? (
          <Skeleton className="h-40 w-full" />
        ) : milestones.length ? (
          <ol className="max-h-[28rem] space-y-4 overflow-y-auto border-l border-border pl-5">
            {milestones.map((m) => (
              <li key={m.id} className="relative">
                <span aria-hidden className="absolute top-1.5 -left-[25px] size-2.5 rounded-full bg-primary ring-4 ring-card" />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-muted-foreground">{formatDateLabel(m.date)}</p>
                    <p className="text-sm font-semibold text-foreground">{m.title}</p>
                    {m.detail && <p className="text-sm text-muted-foreground">{m.detail}</p>}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <Badge variant="secondary" className={MILESTONE_STYLES[m.kind]}>
                        {MILESTONE_LABELS[m.kind]}
                      </Badge>
                      {m.by && <span className="text-xs text-muted-foreground">{m.by}</span>}
                    </div>
                  </div>
                  {canAdd &&
                    (confirming === m.id ? (
                      <span className="flex shrink-0 gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setConfirming(null)}>
                          Keep
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={remove.isPending}
                          onClick={() =>
                            remove.mutate(m.id, {
                              onSuccess: () => setConfirming(null),
                              onError: (e) => toast.error(e instanceof AuthApiError ? e.message : "That wasn't removed."),
                            })
                          }
                        >
                          Remove
                        </Button>
                      </span>
                    ) : (
                      <Button variant="ghost" size="icon-xs" aria-label={`Remove ${m.title}`} onClick={() => setConfirming(m.id)}>
                        <Trash2 />
                      </Button>
                    ))}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Flag className="size-4" />
            No milestones yet. APIs that reach production are added here on their own.
          </p>
        )}
      </CardContent>
      {adding && <MilestoneDialog onClose={() => setAdding(false)} />}
    </Card>
  );
}
