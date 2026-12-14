import type { Kpi } from "@/types/api";

// Where figures are shortened and where they stay in full:
// - Cards and KPI tiles: shortened to at most 3 significant digits ("2.57M",
//   "ETB 26.9B") with `formatCompact` / `formatCompactCurrency`, and the full
//   value shown on hover (see `CompactNumber`).
// - Tables and every export (CSV, PDF, Excel): always in full
//   ("2,232,593,350.43", "39,188"), because people copy those exact figures.
// - Chart axis ticks (`formatAxisTick`) and the Comparison key-insight sentences
//   (`formatCompactAmount`) also shorten.

const wholeNumberFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const amountFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Counts and other whole numbers: "39,188". */
export function formatNumber(value: number): string {
  return wholeNumberFormatter.format(value);
}

const axisTickFormatter = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** Chart axis ticks only: "0", "950", "40K", "200M", "1.5B". */
export function formatAxisTick(value: number): string {
  return axisTickFormatter.format(value);
}

const compactAmountFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Large amounts shortened to M or B: "1.61B", "548.32M"; below a million in full. */
export function formatCompactAmount(value: number): string {
  return Math.abs(value) >= 1_000_000 ? compactAmountFormatter.format(value) : amountFormatter.format(value);
}

const compactFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumSignificantDigits: 3,
});

/** Card figures below this are short already, so they stay in full with no hover. */
export const COMPACT_FROM = 1_000;

/** Card figures, at most 3 significant digits: "950", "35.7K", "2.57M", "26.9B". */
export function formatCompact(value: number): string {
  return compactFormatter.format(value);
}

/** Card amounts with their currency: "ETB 10.5K", "ETB 26.9B". */
export function formatCompactCurrency(value: number, currency = "ETB"): string {
  return `${currency} ${compactFormatter.format(value)}`;
}

/** Bare amount with two decimals: "2,232,593,350.43". */
export function formatAmountValue(value: number): string {
  return amountFormatter.format(value);
}

/** Amount with its currency: "ETB 2,232,593,350.43". */
export function formatCurrency(value: number, currency = "ETB"): string {
  return `${currency} ${amountFormatter.format(value)}`;
}

/** Same as `formatCurrency`; kept for existing callers. */
export function formatCurrencyFull(value: number, currency = "ETB"): string {
  return formatCurrency(value, currency);
}

export function formatPercent(fraction: number, fractionDigits = 2): string {
  return `${(fraction * 100).toFixed(fractionDigits)}%`;
}

export function formatSignedPercent(fraction: number, fractionDigits = 1): string {
  const sign = fraction > 0 ? "+" : "";
  return `${sign}${(fraction * 100).toFixed(fractionDigits)}%`;
}

export function formatKpiValue(kpi: Pick<Kpi, "value" | "format" | "unit">): string {
  switch (kpi.format) {
    case "currency":
      return formatCurrency(kpi.value, kpi.unit);
    case "percent":
      return formatPercent(kpi.value);
    case "number":
    default:
      return formatNumber(kpi.value);
  }
}
