"use client";

import { useState } from "react";
import { CalendarDays, CalendarRange, Check, ChevronDown, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  MAX_CUSTOM_DAYS,
  buildPeriodPresets,
  countDays,
  formatFullRangeLabel,
  formatLongDate,
  todayIso,
  type OverviewPeriod,
} from "@/lib/overview";
import { cn } from "@/lib/utils";

export function PeriodPicker({
  value,
  onChange,
  dataFrom,
  minDate,
  size = "default",
}: {
  value: OverviewPeriod;
  onChange: (period: OverviewPeriod) => void;
  /** First day with data; earlier days stay pickable. */
  dataFrom?: string;
  /** Earliest pickable day, "YYYY-MM-DD"; nothing before it can be applied. */
  minDate?: string;
  /** "sm" is the 40px control used inside filter bars. */
  size?: "default" | "sm";
}) {
  const [open, setOpen] = useState(false);
  // Worked out on each render so a picker left open past midnight still ends on the real today.
  const presets = buildPeriodPresets();
  const today = todayIso();
  const [customOpen, setCustomOpen] = useState(false);
  const [draftFrom, setDraftFrom] = useState<string | null>(value.range.from);
  const [draftTo, setDraftTo] = useState<string | null>(value.range.to);

  function handleOpenChange(next: boolean) {
    if (next) {
      // Every open starts from the applied range.
      setDraftFrom(value.range.from);
      setDraftTo(value.range.to);
      // The custom fields stay tucked away unless a custom range is what's applied.
      setCustomOpen(value.preset === null);
    }
    setOpen(next);
  }

  function reset() {
    setDraftFrom(null);
    setDraftTo(null);
  }

  const reversed = !!draftFrom && !!draftTo && draftTo < draftFrom;
  const selectedDays = draftFrom && draftTo && !reversed ? countDays({ from: draftFrom, to: draftTo }) : 0;
  const tooLong = selectedDays > MAX_CUSTOM_DAYS;
  const tooEarly = !!minDate && !!draftFrom && draftFrom < minDate;
  const canApply = !!draftFrom && !!draftTo && !reversed && !tooLong && !tooEarly;

  function apply() {
    if (!canApply || !draftFrom || !draftTo) return;
    const preset = presets.find((p) => p.range.from === draftFrom && p.range.to === draftTo);
    onChange({ preset: preset?.id ?? null, range: { from: draftFrom, to: draftTo } });
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            aria-expanded={open}
            aria-label={`Period: ${formatFullRangeLabel(value.range)}`}
            className={cn(
              "gap-1 rounded-[10px] bg-card px-2.5 text-[13px] font-normal",
              size === "sm" ? "h-10" : "h-11",
              open && "border-primary",
            )}
          />
        }
      >
        <CalendarDays className="size-3.5 shrink-0 text-primary-strong" />
        <span className="flex-1 text-left font-medium whitespace-nowrap tabular-nums">
          {formatFullRangeLabel(value.range)}
        </span>
        <ChevronDown className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </PopoverTrigger>

      <PopoverContent
        align="end"
        className="w-[240px] max-w-[calc(100vw-32px)] overflow-hidden rounded-xl p-0 shadow-lg ring-1 ring-border"
      >
        {/* One view at a time: presets (apply on one click), or the custom start/end date fields. */}
        {!customOpen && (
          <div className="p-1.5">
            <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
              Date range
            </p>
            <ul>
              {presets.map((preset) => {
                const active = value.preset === preset.id;
                return (
                  <li key={preset.id}>
                    <Button
                      variant="ghost"
                      aria-pressed={active}
                      onClick={() => {
                        onChange({ preset: preset.id, range: preset.range });
                        setOpen(false);
                      }}
                      className={cn(
                        "w-full justify-between rounded-md px-2.5 text-left text-[13px] font-normal text-foreground-2",
                        active && "bg-primary-soft font-semibold text-primary-strong hover:bg-primary-soft hover:text-primary-strong",
                      )}
                    >
                      {preset.label}
                      {active && <Check className="size-3.5" />}
                    </Button>
                  </li>
                );
              })}
            </ul>
            {/* Set apart from the presets so it reads as its own action. */}
            <div className="mt-1.5 border-t border-line-soft px-1 pt-2 pb-1">
              <Button
                variant="outline"
                aria-expanded={false}
                onClick={() => setCustomOpen(true)}
                className={cn(
                  "group h-auto w-full justify-start gap-2.5 px-2.5 py-2 text-left font-normal whitespace-normal",
                  value.preset === null
                    ? "border-primary bg-primary-soft"
                    : "border-primary/40 border-dashed hover:border-primary hover:bg-primary-soft",
                )}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-white">
                  <CalendarRange className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-primary-strong">Custom range</span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {value.preset === null ? formatFullRangeLabel(value.range) : "Pick start and end dates"}
                  </span>
                </span>
                <ChevronRight className="size-4 text-primary-strong transition-transform group-hover:translate-x-0.5" />
              </Button>
            </div>
          </div>
        )}

        {customOpen && (
          <div className="p-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCustomOpen(false)}
              className="-mx-1 mb-2 px-1 text-[13px] font-semibold"
            >
              <ChevronLeft className="size-4 text-muted-foreground" />
              Custom range
            </Button>

            <div className="space-y-2">
              {[
                { id: "period-from", label: "Start date", value: draftFrom, onChange: setDraftFrom, min: minDate, max: draftTo ?? today },
                { id: "period-to", label: "End date", value: draftTo, onChange: setDraftTo, min: draftFrom ?? minDate, max: today },
              ].map((field) => (
                <div key={field.id}>
                  <Label
                    htmlFor={field.id}
                    className="mb-1 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    {field.label}
                  </Label>
                  <Input
                    id={field.id}
                    type="date"
                    value={field.value ?? ""}
                    min={field.min}
                    max={field.max}
                    onChange={(e) => field.onChange(e.target.value || null)}
                    className="h-9 bg-card text-xs font-medium tabular-nums focus-visible:text-xs md:text-xs"
                  />
                </div>
              ))}
            </div>
            <p
              className={cn("mt-2 text-[11px]", tooLong || reversed || tooEarly ? "text-bad" : "text-muted-foreground")}
              aria-live="polite"
            >
              {reversed
                ? "End date must be on or after the start date"
                : tooEarly && minDate
                  ? `Start date can't be before ${formatLongDate(minDate)}`
                  : tooLong
                  ? `Pick ${MAX_CUSTOM_DAYS} days or fewer`
                  : !draftFrom
                    ? "Choose a start date"
                    : !draftTo
                      ? "Choose an end date"
                      : `${selectedDays} ${selectedDays === 1 ? "day" : "days"} selected${
                          dataFrom && draftFrom < dataFrom ? `, data from ${formatLongDate(dataFrom)}` : ""
                        }`}
            </p>

            <div className="mt-2 border-t border-line-soft pt-2.5">
              <div className="flex items-center justify-end gap-1.5">
                <Button variant="ghost" onClick={reset} disabled={!draftFrom && !draftTo} className="text-xs text-foreground-2">
                  <RotateCcw className="size-3" />
                  Reset
                </Button>
                <Button onClick={apply} disabled={!canApply} className="px-4 text-xs">
                  Apply
                </Button>
              </div>
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
