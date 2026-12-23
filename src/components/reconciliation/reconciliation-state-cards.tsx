"use client";

import { FilterCards, type FilterCardItem } from "@/components/shared/filter-cards";
import { formatNumber } from "@/lib/format";
import type { ReconciliationState, ReconciliationSummary } from "@/types/api";

const STATES: { id: ReconciliationState; label: string; accentClassName: string }[] = [
  { id: "review", label: "Needs review", accentClassName: "bg-status-pending" },
  { id: "reconciled", label: "Reconciled", accentClassName: "bg-status-success" },
];

/** Channels per reconciliation state. Clicking a card filters the tables below. */
export function ReconciliationStateCards({
  data,
  isLoading,
  active,
  onChange,
}: {
  data: ReconciliationSummary[];
  isLoading?: boolean;
  active: ReconciliationState | null;
  onChange: (next: ReconciliationState | null) => void;
}) {
  const items: FilterCardItem<ReconciliationState>[] = STATES.map((state) => {
    const rows = data.filter((row) => row.state === state.id);
    const pending = rows.reduce((sum, row) => sum + row.pendingCount, 0);
    const reversed = rows.reduce((sum, row) => sum + row.reversedCount, 0);
    return {
      id: state.id,
      label: state.label,
      value: `${formatNumber(rows.length)} ${rows.length === 1 ? "channel" : "channels"}`,
      sub: `${formatNumber(pending)} pending, ${formatNumber(reversed)} reversed`,
      accentClassName: state.accentClassName,
    };
  });

  return (
    <FilterCards
      label="Filter by reconciliation state"
      items={items}
      active={active}
      onChange={onChange}
      isLoading={isLoading}
      loadingCount={STATES.length}
    />
  );
}
