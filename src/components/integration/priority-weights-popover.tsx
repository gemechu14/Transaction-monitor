"use client";

import { CalendarClock, Landmark, SlidersHorizontal, TrendingUp, Users, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SCORE_CRITERIA } from "@/config/request-stages";
import type { ScoreInput } from "@/types/integration";

const CRITERIA: Record<keyof ScoreInput, { icon: LucideIcon; hint: string }> = {
  businessValue: { icon: TrendingUp, hint: "What it earns or saves the bank" },
  regulatory: { icon: Landmark, hint: "Required by NBE or another regulator" },
  users: { icon: Users, hint: "How many customers or staff it reaches" },
  deadline: { icon: CalendarClock, hint: "How soon it is needed" },
};

/** A sample rating, to show how the weights add up. */
const EXAMPLE: ScoreInput = { businessValue: 5, regulatory: 2, users: 4, deadline: 3 };

const QUEUE_ORDER = ["Highest score", "Earliest needed-by date", "Oldest request"];

/** "How priority works": the four criteria, their weights, a worked example and the queue order. */
export function PriorityWeightsPopover({ weights }: { weights: ScoreInput }) {
  const example = SCORE_CRITERIA.reduce((sum, { key }) => sum + EXAMPLE[key] * weights[key], 0) / 100;
  const heaviest = Math.max(...SCORE_CRITERIA.map(({ key }) => weights[key]), 1);

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>
        <SlidersHorizontal data-icon="inline-start" />
        How priority works
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] gap-0 overflow-hidden p-0">
        <div className="flex items-start gap-3 p-4 pb-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <SlidersHorizontal className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">How priority works</p>
            <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">
              The manager rates each request from 1 to 5 on four points. The weighted score runs from 1.00 to 5.00; higher
              goes first.
            </p>
          </div>
        </div>

        <ul className="space-y-3 px-4 pb-4">
          {SCORE_CRITERIA.map(({ key, label }) => {
            const { icon: Icon, hint } = CRITERIA[key];
            return (
              <li key={key} className="flex items-start gap-3">
                <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">{label}</span>
                    <span className="text-sm font-semibold text-foreground tabular-nums">{weights[key]}%</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{hint}</p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-primary/10">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${(weights[key] / heaviest) * 100}%` }} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="space-y-3 border-t border-border bg-muted/50 px-4 py-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Example</p>
            <p className="mt-1 text-[13px] text-foreground-2">
              Rated {SCORE_CRITERIA.map(({ key }) => EXAMPLE[key]).join(", ")} in this order, a request scores{" "}
              <span className="font-semibold text-foreground tabular-nums">{example.toFixed(2)}</span>.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Queue order</p>
            <ol className="mt-1.5 flex flex-wrap gap-1.5">
              {QUEUE_ORDER.map((step, i) => (
                <li
                  key={step}
                  className="flex items-center gap-1.5 rounded-full border border-border bg-card py-0.5 pr-2.5 pl-1 text-xs text-foreground-2"
                >
                  <span className="flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
