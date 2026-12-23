import { WSO2_SOURCE_LABELS, type Wso2ChannelSource } from "@/config/wso2-sources";
import { toISODate, type DateRange } from "@/lib/date";
import { dailySeries } from "@/lib/overview";
import { detectSpikes, type SpikeDay } from "@/lib/spikes";
import type { DailyTransactionTotals } from "@/types/api";

/** One unusual day, with the source it belongs to. */
export interface AnomalyDay extends SpikeDay {
  source: Wso2ChannelSource;
  name: string;
}

/** How one source behaved over the period. */
export interface SourceAnomalySummary {
  source: Wso2ChannelSource;
  name: string;
  /** Median daily transaction count. */
  typical: number;
  spikes: number;
  dips: number;
  unusualDays: number;
  /** ISO date of the latest unusual day. */
  lastUnusual?: string;
  /** The unusual day furthest from typical. */
  biggest?: AnomalyDay;
  /** False when the period is too short to judge what is normal. */
  enoughData: boolean;
}

/**
 * Runs the daily baseline check on every source. Sources with no traffic in the
 * period are left out. Only full days count (today is still filling up).
 */
export function analyseSources(
  bySource: { source: Wso2ChannelSource; data: DailyTransactionTotals | undefined }[],
  range: DateRange,
): { summaries: SourceAnomalySummary[]; days: AnomalyDay[] } {
  const today = toISODate(new Date());
  const summaries: SourceAnomalySummary[] = [];
  const days: AnomalyDay[] = [];

  for (const { source, data } of bySource) {
    if (!data) continue;
    const points = dailySeries(data, range).filter((day) => day.date < today);
    if (!points.some((day) => day.count > 0)) continue;

    const name = WSO2_SOURCE_LABELS[source];
    const result = detectSpikes(points);
    const sourceDays = result.days.map((day) => ({ ...day, source, name }));
    days.push(...sourceDays);

    summaries.push({
      source,
      name,
      typical: result.typical,
      spikes: sourceDays.filter((day) => day.kind === "spike").length,
      dips: sourceDays.filter((day) => day.kind === "dip").length,
      unusualDays: sourceDays.length,
      lastUnusual: sourceDays[0]?.date,
      biggest: [...sourceDays].sort((a, b) => Math.abs(b.deviation) - Math.abs(a.deviation))[0],
      enoughData: result.enoughData,
    });
  }

  days.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.name.localeCompare(b.name)));
  return { summaries, days };
}
