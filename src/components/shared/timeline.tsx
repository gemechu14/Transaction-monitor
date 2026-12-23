import type { ReactNode } from "react";
import { Check, CircleDashed, Clock, X, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type TimelineState = "done" | "failed" | "waiting" | "skipped";

export interface TimelineStep {
  title: string;
  description?: ReactNode;
  /** Shown on the right, e.g. a time. Steps without one show their state instead. */
  time?: ReactNode;
  /** A smaller line under the time, e.g. "+120 ms". */
  timeNote?: ReactNode;
  state: TimelineState;
}

const STATE_LOOK: Record<TimelineState, { icon: LucideIcon; className: string; word: string }> = {
  done: { icon: Check, className: "bg-status-success/10 text-status-success", word: "Done" },
  failed: { icon: X, className: "bg-status-failed/10 text-status-failed", word: "Failed" },
  waiting: { icon: Clock, className: "bg-status-pending/15 text-status-pending", word: "Waiting" },
  skipped: { icon: CircleDashed, className: "bg-muted text-muted-foreground", word: "Not reached" },
};

/** A vertical list of steps with a status icon each, joined by a line. */
export function Timeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="relative">
      {steps.map((step, index) => {
        const look = STATE_LOOK[step.state];
        const Icon = look.icon;
        return (
          <li key={`${step.title}-${index}`} className="relative flex gap-3 pb-5 last:pb-0">
            {index < steps.length - 1 && (
              <span aria-hidden className="absolute top-8 bottom-0 left-[15px] w-px bg-border" />
            )}
            <span
              className={cn(
                "z-10 grid size-8 shrink-0 place-items-center rounded-full",
                look.className,
              )}
            >
              <Icon className="size-4" strokeWidth={2.4} aria-hidden />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <p className="text-sm font-medium text-foreground">
                {step.title}
                <span className="sr-only">, {look.word}</span>
              </p>
              {step.description && (
                <p className="text-[13px] text-muted-foreground">{step.description}</p>
              )}
            </div>
            <div className="shrink-0 pt-1 text-right">
              <p className="text-[13px] text-foreground tabular-nums">{step.time ?? look.word}</p>
              {step.timeNote && (
                <p className="text-xs text-muted-foreground tabular-nums">{step.timeNote}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
