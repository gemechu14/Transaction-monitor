import type { Wso2Source } from "@/config/wso2-sources";
import type { DateRange } from "@/lib/date";
import { formatDateLabel } from "@/lib/date";
import { formatNumber, formatSignedPercent } from "@/lib/format";
import { formatEtb, formatFullRangeLabel, formatRangeLabel } from "@/lib/overview";
import type { LiveSourceRow } from "@/lib/reports-live";
import type { SpikeDay } from "@/lib/spikes";

import type { ExportRequest, ReportAuthor } from "./report-builders";
import { fileSlug } from "./report-spec";

const LIVE_NOTE =
  "Figures are live WSO2 totals. Success and failure rates and latency are not included because the API does not provide them yet.";

/** Report templates built from the live figures on the Reports page. */

export function buildSourcePulseReport(
  input: {
    rows: LiveSourceRow[];
    totals: { count: number; amount: number };
    amountChange: number | null;
    countChange: number | null;
    source: Wso2Source;
    sourceLabel: string;
    range: DateRange;
  },
  author: ReportAuthor,
): ExportRequest {
  const { rows, totals, amountChange, countChange, source, sourceLabel, range } = input;
  const vsPrevious = (change: number | null) =>
    change === null ? "No previous figures" : `${formatSignedPercent(change)} vs previous period`;

  return {
    fileBase: `source-pulse-${fileSlug(source)}-${range.from}-${range.to}`,
    spec: {
      code: "REPORTS",
      eyebrow: "Source pulse",
      title: "Source pulse",
      reportName: "Source pulse",
      periodLabel: formatFullRangeLabel(range),
      scope: `${sourceLabel} · ${formatRangeLabel(range)}`,
      orientation: "portrait",
      keyFigures: [
        { label: "Total amount", value: formatEtb(totals.amount), detail: vsPrevious(amountChange) },
        { label: "Transactions", value: formatNumber(totals.count), detail: vsPrevious(countChange) },
        {
          label: "Average amount",
          value: formatEtb(totals.count ? totals.amount / totals.count : 0),
          detail: `${formatNumber(rows.filter((r) => r.transactionCount > 0).length)} active sources`,
        },
      ],
      takeaways: [],
      tables: [
        {
          title: "By source",
          note: "Against the previous period of equal length",
          pdf: true,
          columns: [
            { header: "Source", kind: "text", width: 1.6 },
            { header: "Transactions", kind: "count" },
            { header: "Amount (ETB)", kind: "etb" },
            { header: "Count change", kind: "change" },
            { header: "Amount change", kind: "change" },
          ],
          rows: rows.map((r) => [r.name, r.transactionCount, r.totalValue, r.change, r.amountChange]),
        },
      ],
      notes: [LIVE_NOTE],
      ...author,
    },
  };
}

export function buildUnusualDaysReport(
  input: {
    days: SpikeDay[];
    typical: number;
    enoughData: boolean;
    source: Wso2Source;
    sourceLabel: string;
    range: DateRange;
  },
  author: ReportAuthor,
): ExportRequest {
  const { days, typical, enoughData, source, sourceLabel, range } = input;
  const spikes = days.filter((d) => d.kind === "spike").length;

  return {
    fileBase: `unusual-days-${fileSlug(source)}-${range.from}-${range.to}`,
    spec: {
      code: "REPORTS",
      eyebrow: "Spike check",
      title: "Unusual days",
      reportName: "Unusual days",
      periodLabel: formatFullRangeLabel(range),
      scope: `${sourceLabel} · ${formatRangeLabel(range)}`,
      orientation: "portrait",
      keyFigures: [
        {
          label: "Unusual days",
          value: enoughData ? formatNumber(days.length) : "—",
          detail: enoughData ? `${spikes} spikes, ${days.length - spikes} dips` : "Fewer than 7 full days",
        },
        { label: "Typical day", value: formatNumber(Math.round(typical)), detail: "Median daily transactions" },
      ],
      takeaways: [],
      tables: [
        {
          title: "Unusual days",
          note: "Newest first",
          pdf: true,
          columns: [
            { header: "Day", kind: "text", width: 1.4 },
            { header: "Type", kind: "text", width: 0.8 },
            { header: "Transactions", kind: "count" },
            { header: "Typical day", kind: "count" },
            { header: "Difference", kind: "change" },
            { header: "Amount (ETB)", kind: "etb" },
          ],
          rows: days.map((d) => [
            formatDateLabel(d.date),
            d.kind === "spike" ? "Spike" : "Dip",
            d.count,
            Math.round(d.typical),
            d.deviation,
            d.value,
          ]),
        },
      ],
      notes: [
        "A day is unusual when its transaction count is far outside the period's day-to-day spread (median and MAD) and at least 20% off the typical day. Today is left out until it is over.",
      ],
      ...author,
    },
  };
}
