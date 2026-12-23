"use client";

import { SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SCORE_CRITERIA } from "@/config/request-stages";
import type { ScoreInput } from "@/types/integration";

/** "How priority works": the four criteria and their weights. */
export function PriorityWeightsPopover({ weights }: { weights: ScoreInput }) {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>
        <SlidersHorizontal data-icon="inline-start" />
        How priority works
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <p className="text-sm font-semibold text-foreground">Priority score</p>
        <p className="mt-1 text-[13px] text-muted-foreground">
          The integration team rates each criterion from 1 to 5. The score is the weighted average, so 5.00 is the most
          urgent. The queue puts the highest score first, then the earliest needed-by date.
        </p>
        <ul className="mt-3 space-y-1.5 text-sm">
          {SCORE_CRITERIA.map(({ key, label }) => (
            <li key={key} className="flex justify-between">
              <span>{label}</span>
              <span className="font-semibold text-foreground tabular-nums">{weights[key]}%</span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
