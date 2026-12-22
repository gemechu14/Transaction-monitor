"use client";

import { Check, CircleAlert, Info, Loader2, Sparkles, ThumbsUp } from "lucide-react";

import { ExperienceBadge, MemberAvatar } from "@/components/team/team-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FIT_LABELS, FIT_STYLES } from "@/config/tasks";
import { useAssignSuggestions } from "@/hooks";
import { cn } from "@/lib/utils";
import type { Suggestion, SuggestionParams } from "@/types/tasks";

const TONE_ICON = { good: ThumbsUp, info: Info, warn: CircleAlert } as const;
const TONE_STYLE = {
  good: "text-emerald-700 dark:text-status-success",
  info: "text-muted-foreground",
  warn: "text-amber-700 dark:text-status-pending",
} as const;

function SuggestionRow({
  s,
  selected,
  onToggle,
  disabled,
}: {
  s: Suggestion;
  selected: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  return (
    <li>
      <Button
        type="button"
        variant="outline"
        onClick={onToggle}
        disabled={disabled}
        aria-pressed={selected}
        className={cn(
          "h-auto w-full items-start justify-start gap-3 rounded-lg p-3 text-left font-normal whitespace-normal",
          selected && "border-primary bg-primary-soft/60 hover:bg-primary-soft",
        )}
      >
        <MemberAvatar id={s.memberId} name={s.name} size="sm" />
        <span className="min-w-0 flex-1 space-y-1.5">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium text-foreground">{s.name}</span>
            <Badge variant="secondary" className={FIT_STYLES[s.fit]}>
              {FIT_LABELS[s.fit]}
            </Badge>
            <ExperienceBadge level={s.experience} />
          </span>
          <ul className="space-y-0.5">
            {s.reasons.map((r) => {
              const Icon = TONE_ICON[r.tone];
              return (
                <li key={r.text} className={cn("flex items-start gap-1.5 text-xs", TONE_STYLE[r.tone])}>
                  <Icon aria-hidden className="mt-0.5 size-3 shrink-0" />
                  <span>{r.text}</span>
                </li>
              );
            })}
          </ul>
        </span>
        <span
          aria-hidden
          className={cn(
            "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-border",
            selected && "border-primary bg-primary text-primary-foreground",
          )}
        >
          {selected && <Check className="size-3" />}
        </span>
      </Button>
    </li>
  );
}

/**
 * Who should take the work, ranked: free or busy, away, the same or a similar API
 * before, the business area, skills, and experience against the priority. Click to
 * pick one or more people.
 */
export function AssignSuggestions({
  params,
  selected,
  onChange,
  enabled = true,
  limit = 5,
}: {
  params: SuggestionParams;
  selected: string[];
  onChange: (ids: string[]) => void;
  enabled?: boolean;
  limit?: number;
}) {
  const query = useAssignSuggestions(params, enabled);
  const all = query.data?.suggestions ?? [];
  // Always show the people already chosen, even when they aren't near the top.
  const shown = [...all.slice(0, limit), ...all.slice(limit).filter((s) => selected.includes(s.memberId))];
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  return (
    <section aria-label="Suggested people" className="space-y-2">
      <div className="flex items-center gap-2">
        <Sparkles className="size-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Suggested people</h3>
        {query.isFetching && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
      </div>
      <p className="text-xs text-muted-foreground">
        Ranked by free time over the next two weeks, past work on the same or similar APIs, skills, and experience for
        the priority.
      </p>
      {!enabled ? (
        <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
          Write a title or choose an API to see who fits.
        </p>
      ) : query.isPending ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : query.error ? (
        <p className="text-sm text-destructive">Suggestions couldn&apos;t load. You can still choose people below.</p>
      ) : shown.length ? (
        <ul className="space-y-2">
          {shown.map((s) => (
            <SuggestionRow key={s.memberId} s={s} selected={selected.includes(s.memberId)} onToggle={() => toggle(s.memberId)} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Nobody else is on the team yet. Register members first.</p>
      )}
      {all.length > shown.length && (
        <p className="text-xs text-muted-foreground">
          {all.length - shown.length} more {all.length - shown.length === 1 ? "person" : "people"} ranked lower.
        </p>
      )}
    </section>
  );
}
