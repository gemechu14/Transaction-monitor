"use client";

import { Check, CircleAlert, Info, Loader2, Sparkles, ThumbsUp } from "lucide-react";

import { ExperienceBadge, MemberAvatar } from "@/components/team/team-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useOwnerSuggestions } from "@/hooks";
import { cn } from "@/lib/utils";
import type { Fit, OwnerSuggestionParams, Suggestion } from "@/types/suggestions";

const FIT_LABELS: Record<Fit, string> = { best: "Best fit", good: "Good fit", caution: "Possible", avoid: "Not now" };
const FIT_STYLES: Record<Fit, string> = {
  best: "bg-status-success/12 text-emerald-700 dark:text-status-success",
  good: "bg-primary-soft text-primary-strong",
  caution: "bg-status-pending/15 text-amber-700 dark:text-status-pending",
  avoid: "bg-muted text-muted-foreground",
};
const TONE_ICON = { good: ThumbsUp, info: Info, warn: CircleAlert } as const;
const TONE_STYLE = {
  good: "text-emerald-700 dark:text-status-success",
  info: "text-muted-foreground",
  warn: "text-amber-700 dark:text-status-pending",
} as const;

function SuggestionRow({ s, selected, onPick }: { s: Suggestion; selected: boolean; onPick: () => void }) {
  return (
    <li>
      <Button
        type="button"
        variant="outline"
        onClick={onPick}
        aria-pressed={selected}
        className={cn(
          "h-auto w-full items-start justify-start gap-3 rounded-lg bg-card p-3 text-left font-normal whitespace-normal",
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
 * Who should own the request, ranked: free or busy over the next two weeks, away,
 * similar work delivered before, skills, and experience for its priority. Pick one.
 */
export function OwnerSuggestions({
  params,
  selected,
  onPick,
  limit = 4,
}: {
  params: OwnerSuggestionParams;
  selected: string;
  onPick: (id: string) => void;
  limit?: number;
}) {
  const query = useOwnerSuggestions(params);
  const all = query.data?.suggestions ?? [];
  // Keep the chosen person in view even when they aren't near the top.
  const shown = [...all.slice(0, limit), ...all.slice(limit).filter((s) => s.memberId === selected)];

  return (
    <section aria-label="Suggested owners" className="space-y-2">
      <div className="flex items-center gap-2">
        <Sparkles className="size-4 text-primary" />
        <h4 className="text-sm font-semibold text-foreground">Suggested owners</h4>
        {query.isFetching && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
      </div>
      {query.isPending ? (
        <div className="space-y-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : query.error ? (
        <p className="text-sm text-destructive">Suggestions couldn&apos;t load. You can still choose the owner below.</p>
      ) : shown.length ? (
        <ul className="space-y-2">
          {shown.map((s) => (
            <SuggestionRow key={s.memberId} s={s} selected={s.memberId === selected} onPick={() => onPick(s.memberId)} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Register team members to see who fits.</p>
      )}
    </section>
  );
}
