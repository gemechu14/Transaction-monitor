"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { DataTableColumnMenu } from "./data-table-column-menu";
import { DataTablePagination, PAGE_SIZE_OPTIONS, type DataTablePaging } from "./data-table-pagination";
import { compareValues, type DataTableColumn, type DataTableSort, type SortDirection } from "./data-table-utils";

export type { DataTablePaging } from "./data-table-pagination";
export type { DataTableColumn, DataTableSort } from "./data-table-utils";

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
  /** Sort applied on first render; the user can change it from the headers. */
  defaultSort?: DataTableSort;
  /**
   * Rows per page when the table pages in the browser. The footer only shows
   * once there is more than one page's worth of rows at the smallest size.
   */
  pageSize?: number;
  pageSizeOptions?: number[];
  /** Paging done by the API: `rows` is then the current page only. */
  paging?: DataTablePaging;
  /** Adds a "Columns" menu for showing and hiding columns. */
  columnMenu?: boolean;
  /** Filters or buttons shown above the table, left of the column menu. */
  toolbar?: ReactNode;
}

/** Numbers start high-to-low, text A-to-Z. */
function firstDirection<T>(column: DataTableColumn<T>): SortDirection {
  return column.align === "right" ? "desc" : "asc";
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
  defaultSort,
  pageSize: initialPageSize = PAGE_SIZE_OPTIONS[0],
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  paging,
  columnMenu,
  toolbar,
}: DataTableProps<T>) {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(
    () => new Set(columns.filter((c) => c.hidden).map((c) => c.key)),
  );
  const shownColumns = columns.filter((c) => !hidden.has(c.key));

  function toggleColumn(key: string, visible: boolean) {
    setHidden((current) => {
      const next = new Set(current);
      if (visible) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const [sort, setSort] = useState<DataTableSort | null>(defaultSort ?? null);
  const [clientPage, setClientPage] = useState({ page: 1, pageSize: initialPageSize });

  const sortedRows = useMemo(() => {
    const column = sort && columns.find((c) => c.key === sort.key);
    if (!sort || !column?.value) return rows;
    const value = column.value;
    const sign = sort.direction === "asc" ? 1 : -1;
    // Copy first; the caller's array stays untouched.
    return [...rows].sort((a, b) => sign * compareValues(value(a), value(b)));
  }, [rows, columns, sort]);

  const total = paging ? paging.total : sortedRows.length;
  const pageSize = paging ? paging.pageSize : clientPage.pageSize;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  // A shorter list (new filter, fewer rows) must not leave the table on an empty page.
  const page = Math.min(paging ? paging.page : clientPage.page, pageCount);
  const visibleRows = paging ? sortedRows : sortedRows.slice((page - 1) * pageSize, page * pageSize);
  const showFooter = !isLoading && total > 0 && (Boolean(paging) || total > Math.min(...pageSizeOptions));

  function goToPage(next: number) {
    if (paging) paging.onPageChange(next);
    else setClientPage((current) => ({ ...current, page: next }));
  }

  function changePageSize(next: number) {
    if (paging) paging.onPageSizeChange(next);
    else setClientPage({ page: 1, pageSize: next });
  }

  /** First click sorts, the second flips it, the third goes back to the original order. */
  function toggleSort(column: DataTableColumn<T>) {
    const first = firstDirection(column);
    if (!paging) setClientPage((current) => ({ ...current, page: 1 }));
    setSort((current) => {
      if (current?.key !== column.key) return { key: column.key, direction: first };
      if (current.direction === first) return { key: column.key, direction: first === "asc" ? "desc" : "asc" };
      return null;
    });
  }

  const alignClass = (column: DataTableColumn<T>) => (column.align === "right" ? "text-right" : "text-left");

  return (
    <div>
      {(toolbar || columnMenu) && (
        <div className="flex flex-wrap items-center gap-2 pb-3">
          {toolbar}
          {columnMenu && (
            <div className="ml-auto">
              <DataTableColumnMenu
                columns={columns.filter((c) => !c.fixed)}
                hidden={hidden}
                onToggle={toggleColumn}
              />
            </div>
          )}
        </div>
      )}
      <Table aria-label={label} aria-busy={isLoading || undefined} containerClassName={containerClassName}>
        <TableHeader className={cn(stickyHeader && "sticky top-0 z-10 bg-card shadow-[inset_0_-1px_0_var(--border)]")}>
          <TableRow className="hover:bg-transparent">
            {shownColumns.map((column) => {
              const active = sort?.key === column.key ? sort.direction : null;
              const Icon = active === "asc" ? ArrowUp : active === "desc" ? ArrowDown : ChevronsUpDown;
              return (
                <TableHead
                  key={column.key}
                  scope="col"
                  aria-sort={active ? (active === "asc" ? "ascending" : "descending") : undefined}
                  className={cn("text-xs text-muted-foreground", alignClass(column), column.headClassName)}
                >
                  {column.value ? (
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => toggleSort(column)}
                      className={cn(
                        "-mx-1.5 px-1.5 text-xs font-medium hover:bg-transparent",
                        column.align === "right" && "flex-row-reverse",
                        active ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {column.header}
                      <Icon className={cn("size-3.5", !active && "opacity-40")} aria-hidden />
                    </Button>
                  ) : (
                    column.header
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: loadingRows }, (_, index) => (
              <TableRow key={index} className="hover:bg-transparent">
                {shownColumns.map((column) => (
                  <TableCell key={column.key} className={alignClass(column)}>
                    <Skeleton className={cn("h-4", column.align === "right" ? "ml-auto w-16" : "w-24")} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={shownColumns.length} className="h-24 text-center text-sm text-muted-foreground">
                {empty}
              </TableCell>
            </TableRow>
          ) : (
            visibleRows.map((row) => (
              <TableRow key={rowKey(row)} className={rowClassName?.(row)}>
                {shownColumns.map((column) => (
                  <TableCell key={column.key} className={cn(alignClass(column), column.className)}>
                    {column.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {showFooter && (
        <DataTablePagination
          page={page}
          pageSize={pageSize}
          total={total}
          pageSizeOptions={pageSizeOptions}
          onPageChange={goToPage}
          onPageSizeChange={changePageSize}
        />
      )}
    </div>
  );
}
