import type { Kpi } from "@/types/api";

// Figures are always written in full ("2,232,593,350.43", "39,188"), never
// abbreviated to K, M or B, on screen and in every export. The exceptions are
// chart axis ticks (`formatAxisTick`), and the Comparison share-of-amount ring
// and key-insight sentences (`formatCompactAmount`), where full numbers get in
// the way.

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

/** "45 min", "3 h 20 min", "2 d 4 h". */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${Math.max(0, minutes)} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`;
  const days = Math.floor(hours / 24);
  return hours % 24 ? `${days} d ${hours % 24} h` : `${days} d`;
}
