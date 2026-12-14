import type { ReactNode } from "react";

/** A value a column sorts by. */
export type SortValue = string | number | boolean | Date | null | undefined;

export type SortDirection = "asc" | "desc";

export interface DataTableSort {
  key: string;
  direction: SortDirection;
}

export interface DataTableColumn<T> {
  /** Unique id; also the sort key. */
  key: string;
  /** Header text; also the label in the column menu. */
  header: string;
  cell: (row: T) => ReactNode;
  /** The column's raw value. Setting it makes the column sortable. */
  value?: (row: T) => SortValue;
  /** Numbers and amounts go right. */
  align?: "left" | "right";
  /** Extra classes for this column's cells. */
  className?: string;
  /** Extra classes for this column's header. */
  headClassName?: string;
  /** Starts hidden; the user can turn it on from the column menu. */
  hidden?: boolean;
  /** Always shown; left out of the column menu. */
  fixed?: boolean;
}

/**
 * Compares two cell values: empty values last, numbers and dates by size,
 * text naturally ("Channel 2" before "Channel 10"), case-insensitive.
 */
export function compareValues(a: SortValue, b: SortValue): number {
  const aEmpty = a === null || a === undefined || a === "";
  const bEmpty = b === null || b === undefined || b === "";
  if (aEmpty || bEmpty) return aEmpty === bEmpty ? 0 : aEmpty ? 1 : -1;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
}
