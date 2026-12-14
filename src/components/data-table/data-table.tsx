"use client";

import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import type { DataTableColumn } from "./data-table-utils";

export type { DataTableColumn } from "./data-table-utils";

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  /** Stable id for each row. */
  rowKey: (row: T) => string;
  /** Names the table for screen readers. */
  label?: string;
  isLoading?: boolean;
  /** Skeleton rows shown while loading. */
  loadingRows?: number;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  /** Extra classes for a row, e.g. to dim it. */
  rowClassName?: (row: T) => string | undefined;
  /** Classes for the scrolling wrapper, e.g. a max height for a sticky header. */
  containerClassName?: string;
  /** Keeps the header visible while the rows scroll (needs a max height). */
  stickyHeader?: boolean;
}

/**
 * The one table for every list. A column only needs `key`, `header` and `cell`;
 * the rest is opt-in.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  label,
  isLoading,
  loadingRows = 5,
  empty = "No records to show",
  rowClassName,
  containerClassName,
  stickyHeader,
}: DataTableProps<T>) {
  const alignClass = (column: DataTableColumn<T>) => (column.align === "right" ? "text-right" : "text-left");

  return (
    <Table aria-label={label} aria-busy={isLoading || undefined} containerClassName={containerClassName}>
      <TableHeader className={cn(stickyHeader && "sticky top-0 z-10 bg-card shadow-[inset_0_-1px_0_var(--border)]")}>
        <TableRow className="hover:bg-transparent">
          {columns.map((column) => (
            <TableHead
              key={column.key}
              scope="col"
              className={cn("text-xs text-muted-foreground", alignClass(column), column.headClassName)}
            >
              {column.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          Array.from({ length: loadingRows }, (_, index) => (
            <TableRow key={index} className="hover:bg-transparent">
              {columns.map((column) => (
                <TableCell key={column.key} className={alignClass(column)}>
                  <Skeleton className={cn("h-4", column.align === "right" ? "ml-auto w-16" : "w-24")} />
                </TableCell>
              ))}
            </TableRow>
          ))
        ) : rows.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={columns.length} className="h-24 text-center text-sm text-muted-foreground">
              {empty}
            </TableCell>
          </TableRow>
        ) : (
          rows.map((row) => (
            <TableRow key={rowKey(row)} className={rowClassName?.(row)}>
              {columns.map((column) => (
                <TableCell key={column.key} className={cn(alignClass(column), column.className)}>
                  {column.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
