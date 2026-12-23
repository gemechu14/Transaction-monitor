import type { DailyPoint } from "@/lib/overview";

export type SpikeKind = "spike" | "dip";

export interface SpikeDay extends DailyPoint {
  /** The typical day's transaction count (median of the period). */
  typical: number;
  /** Fraction above (+) or below (-) the typical day. */
  deviation: number;
  kind: SpikeKind;
}

export interface SpikeResult {
  /** Median daily transaction count; 0 when there are too few days. */
  typical: number;
  /** Unusual days, newest first. */
  days: SpikeDay[];
  /** False when the period is too short to judge what is normal. */
  enoughData: boolean;
}

/** Fewer full days than this and "normal" can't be judged. */
export const MIN_DAYS_FOR_SPIKES = 7;
/** How many robust standard deviations from the median count as unusual. */
const THRESHOLD = 3;
/** Ignore differences smaller than this share of the typical day, however steady the data is. */
const MIN_RELATIVE_CHANGE = 0.2;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Days whose transaction count is far from the period's typical day. Uses the
 * median and the median absolute deviation (MAD), so one huge day doesn't hide
 * the others. Pass full days only (leave today out).
 */
export function detectSpikes(points: DailyPoint[]): SpikeResult {
  if (points.length < MIN_DAYS_FOR_SPIKES) {
    return { typical: 0, days: [], enoughData: false };
  }

  const counts = points.map((p) => p.count);
  const typical = median(counts);
  const mad = median(counts.map((c) => Math.abs(c - typical)));
  // 1.4826 × MAD estimates the standard deviation for normally distributed data.
  const spread = Math.max(1.4826 * mad, 1);

  const days = points
    .filter((p) => {
      const difference = p.count - typical;
      const bigEnough = typical === 0 || Math.abs(difference) / typical >= MIN_RELATIVE_CHANGE;
      return Math.abs(difference) / spread >= THRESHOLD && bigEnough;
    })
    .map((p) => ({
      ...p,
      typical,
      deviation: typical ? (p.count - typical) / typical : 1,
      kind: (p.count > typical ? "spike" : "dip") as SpikeKind,
    }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  return { typical, days, enoughData: true };
}
