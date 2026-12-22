import type {
  AllAdvancedParams,
  AnomalyParams,
  ChannelDailyFlowParams,
  ChannelSummaryParams,
  DailyTransactionParams,
  DateRangeParams,
  KpiParams,
  PeakLoadParams,
  PeriodSnapshotParams,
  ReconciliationParams,
  TransactionListParams,
  TransactionTrendParams,
} from "@/types/api";
import type { RequestListParams } from "@/types/integration";
import type { ImpactParams } from "@/types/impact";
import type { OwnerSuggestionParams } from "@/types/suggestions";

export const queryKeys = {
  kpis: (params: KpiParams = {}) => ["kpis", params] as const,
  transactionTrends: (params: TransactionTrendParams = {}) =>
    ["transaction-trends", params] as const,
  channelSummary: (params: ChannelSummaryParams = {}) =>
    ["channel-summary", params] as const,
  peakLoad: (params: PeakLoadParams = {}) => ["peak-load", params] as const,
  transactions: (params: TransactionListParams = {}) =>
    ["transactions", params] as const,
  transaction: (id: string | undefined, range: DateRangeParams = {}) =>
    ["transaction", id, range] as const,
  anomalies: (params: AnomalyParams = {}) => ["anomalies", params] as const,
  reconciliation: (params: ReconciliationParams = {}) =>
    ["reconciliation", params] as const,
  channelDailyFlow: (params: ChannelDailyFlowParams = {}) =>
    ["channel-daily-flow", params] as const,
  overviewDataset: () => ["overview-dataset"] as const,
  periodSnapshot: (params: PeriodSnapshotParams = {}) =>
    ["period-snapshot", params] as const,
  allAdvanced: (params: AllAdvancedParams) =>
    ["all-advanced", params] as const,
  dailyTransaction: (params: DailyTransactionParams) =>
    ["daily-transaction", params] as const,
  apiCatalog: () => ["api-catalog"] as const,
  /** Prefix of every request query, for invalidating after a change. */
  requestsAll: () => ["requests"] as const,
  requests: (params: RequestListParams) => ["requests", "list", params] as const,
  request: (id: string) => ["requests", "detail", id] as const,
  /** Under "requests", so every request change refreshes the board. */
  board: () => ["requests", "board"] as const,
  ownerSuggestions: (params: OwnerSuggestionParams) => ["requests", "owner-suggestions", params] as const,
  hubSettings: () => ["hub-settings"] as const,
  /** Prefix of everything that shows team workload, for invalidating after a change. */
  teamAll: () => ["team"] as const,
  members: () => ["team", "members"] as const,
  /** Under "team" because tasks link to directives and finishing one changes its progress. */
  directives: () => ["team", "directives"] as const,
  directive: (id: string) => ["team", "directive", id] as const,
  /** Under "team" because tasks link to open incidents. */
  incidents: (all: boolean) => ["team", "incidents", all] as const,
  incident: (id: string) => ["team", "incident", id] as const,
  /** Under "team" because finished tasks and resolved incidents change it. */
  impact: (params: ImpactParams) => ["team", "impact", params] as const,
};
