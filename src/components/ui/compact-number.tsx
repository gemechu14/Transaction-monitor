"use client";

import type { ReactNode } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  COMPACT_FROM,
  formatAmountValue,
  formatCompact,
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
} from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Wraps a shortened figure so the exact figure shows in a tooltip on hover or
 * keyboard focus. Leave `full` undefined when nothing was shortened; then the
 * children render as they are, with no tooltip.
 */
export function FullValueTooltip({
  full,
  children,
  className,
}: {
  /** The exact figure, e.g. "ETB 26,880,515,263.48". */
  full?: string;
  children: ReactNode;
  className?: string;
}) {
  if (!full) return <span className={className}>{children}</span>;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            tabIndex={0}
            className={cn(
              "cursor-help rounded-sm underline decoration-current/25 decoration-dotted underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
              className,
            )}
          />
        }
      >
        {children}
        <span className="sr-only"> ({full})</span>
      </TooltipTrigger>
      <TooltipContent className="tabular-nums">{full}</TooltipContent>
    </Tooltip>
  );
}

/**
 * A card figure shortened to at most 3 significant digits ("2.57M",
 * "ETB 26.9B"), with the exact value on hover. Use it on cards and KPI tiles,
 * not in tables or exports, which always show full figures.
 */
export function CompactNumber({
  value,
  amount = false,
  currency,
  className,
}: {
  value: number;
  /** Money: the full figure on hover keeps two decimals. Implied when `currency` is set. */
  amount?: boolean;
  /** Shown before the figure, e.g. "ETB". Leave out when the card title already names it. */
  currency?: string;
  className?: string;
}) {
  const full = currency
    ? formatCurrency(value, currency)
    : amount
      ? formatAmountValue(value)
      : formatNumber(value);
  if (Math.abs(value) < COMPACT_FROM) {
    return <span className={className}>{full}</span>;
  }
  const shown = currency ? formatCompactCurrency(value, currency) : formatCompact(value);
  return (
    <FullValueTooltip full={full} className={className}>
      {shown}
    </FullValueTooltip>
  );
}
