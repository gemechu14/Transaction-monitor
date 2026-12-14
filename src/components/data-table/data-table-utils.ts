import type { ReactNode } from "react";

export interface DataTableColumn<T> {
  /** Unique id for the column. */
  key: string;
  /** Header text. */
  header: string;
  cell: (row: T) => ReactNode;
  /** Numbers and amounts go right. */
  align?: "left" | "right";
  /** Extra classes for this column's cells. */
  className?: string;
  /** Extra classes for this column's header. */
  headClassName?: string;
}
