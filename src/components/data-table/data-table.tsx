"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { DataTableColumnMenu } from "./data-table-column-menu";
import { DataTableRowActions, type DataTableRowAction } from "./data-table-row-actions";
import { DataTablePagination, PAGE_SIZE_OPTIONS, type DataTablePaging } from "./data-table-pagination";
import { compareValues, type DataTableColumn, type DataTableSort, type SortDirection } from "./data-table-utils";

export type { DataTablePaging } from "./data-table-pagination";
export type { DataTableRowAction } from "./data-table-row-actions";
export type { DataTableColumn, DataTableSort } from "./data-table-utils";
export { DataTableClear, DataTableSearch } from "./data-table-toolbar";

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
  /** Rows per page when the table pages in the browser. The footer shows whenever there are rows. */
  pageSize?: number;
  pageSizeOptions?: number[];
  /** Paging done by the API: `rows` is then the current page only. */
  paging?: DataTablePaging;
  /** Adds a "Columns" menu for showing and hiding columns. */
  columnMenu?: boolean;
  /** Filters or buttons shown above the table, left of the column menu. */
  toolbar?: ReactNode;
  /** Adds a checkbox to each row and a select-all checkbox to the header. */
  selectable?: boolean;
  /** Buttons for the selected rows, shown in the "N selected" bar. */
  bulkActions?: (selected: T[], clearSelection: () => void) => ReactNode;
  /** Makes rows clickable (and Enter-able), e.g. to open a detail panel. */
  onRowClick?: (row: T) => void;
  /** A "⋯" menu at the end of each row. */
  rowActions?: DataTableRowAction<T>[];
  /** Names a row in its actions menu label; defaults to its key. */
  rowLabel?: (row: T) => string;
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
  selectable,
  bulkActions,
  onRowClick,
  rowActions,
  rowLabel = rowKey,
}: DataTableProps<T>) {
  const [selectedKeys, setSelectedKeys] = useState<ReadonlySet<string>>(() => new Set());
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
  // Always shown once there are rows, so every table ends the same way.
  const showFooter = !isLoading && total > 0;

  // Only rows that still exist count, so a refreshed or filtered list can't keep stale picks.
  const selectedRows = selectable ? rows.filter((row) => selectedKeys.has(rowKey(row))) : [];
  const pageKeys = visibleRows.map(rowKey);
  const pageSelected = pageKeys.filter((key) => selectedKeys.has(key)).length;
  const columnCount = shownColumns.length + (selectable ? 1 : 0) + (rowActions?.length ? 1 : 0);

  function setSelected(keys: string[], selected: boolean) {
    setSelectedKeys((current) => {
      const next = new Set(current);
      for (const key of keys) {
        if (selected) next.add(key);
        else next.delete(key);
      }
      return next;
    });
  }

  function clearSelection() {
    setSelectedKeys(new Set());
  }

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
      {(toolbar || columnMenu || selectedRows.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 pb-3">
          {toolbar}
          {selectedRows.length > 0 && (
            <div className="ml-auto flex items-center gap-2 rounded-lg bg-primary-soft py-1 pr-1 pl-3 text-[13px] font-semibold text-primary-strong">
              <span className="tabular-nums">{selectedRows.length} selected</span>
              {bulkActions?.(selectedRows, clearSelection)}
              <Button variant="ghost" size="icon-sm" aria-label="Clear selection" onClick={clearSelection}>
                <X />
              </Button>
            </div>
          )}
          {columnMenu && (
            <div className={cn(selectedRows.length === 0 && "ml-auto")}>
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
            {selectable && (
              <TableHead className="w-10 pr-0">
                <Checkbox
                  aria-label="Select all rows on this page"
                  checked={pageKeys.length > 0 && pageSelected === pageKeys.length}
                  indeterminate={pageSelected > 0 && pageSelected < pageKeys.length}
                  disabled={isLoading || pageKeys.length === 0}
                  onCheckedChange={(checked) => setSelected(pageKeys, checked)}
                />
              </TableHead>
            )}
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
            {rowActions?.length ? (
              <TableHead className="w-10">
                <span className="sr-only">Actions</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: loadingRows }, (_, index) => (
              <TableRow key={index} className="hover:bg-transparent">
                {selectable && (
                  <TableCell className="w-10 pr-0">
                    <Skeleton className="size-4" />
                  </TableCell>
                )}
                {shownColumns.map((column) => (
                  <TableCell key={column.key} className={alignClass(column)}>
                    <Skeleton className={cn("h-4", column.align === "right" ? "ml-auto w-16" : "w-24")} />
                  </TableCell>
                ))}
                {rowActions?.length ? <TableCell className="w-10" /> : null}
              </TableRow>
            ))
          ) : rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columnCount} className="h-24 text-center text-sm text-muted-foreground">
                {empty}
              </TableCell>
            </TableRow>
          ) : (
            visibleRows.map((row) => {
              const key = rowKey(row);
              const selected = selectedKeys.has(key);
              return (
                <TableRow
                  key={key}
                  data-state={selected ? "selected" : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick && (() => onRowClick(row))}
                  onKeyDown={
                    onRowClick &&
                    ((event) => {
                      // Only the row itself; Enter on a checkbox or menu inside it does its own thing.
                      if (event.key === "Enter" && event.target === event.currentTarget) onRowClick(row);
                    })
                  }
                  className={cn(
                    onRowClick && "cursor-pointer focus-visible:bg-muted/50 focus-visible:outline-none",
                    rowClassName?.(row),
                  )}
                >
                  {selectable && (
                    // Clicks here pick the row; they don't open it.
                    <TableCell className="w-10 pr-0" onClick={(event) => event.stopPropagation()}>
                      <Checkbox
                        aria-label={`Select ${rowLabel(row)}`}
                        checked={selected}
                        onCheckedChange={(checked) => setSelected([key], checked)}
                      />
                    </TableCell>
                  )}
                  {shownColumns.map((column) => (
                    <TableCell key={column.key} className={cn(alignClass(column), column.className)}>
                      {column.cell(row)}
                    </TableCell>
                  ))}
                  {rowActions?.length ? (
                    <TableCell className="w-10 text-right" onClick={(event) => event.stopPropagation()}>
                      <DataTableRowActions row={row} actions={rowActions} rowLabel={rowLabel(row)} />
                    </TableCell>
                  ) : null}
                </TableRow>
              );
            })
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
          summary={selectable ? `${selectedRows.length} of ${total} row(s) selected` : undefined}
        />
      )}
    </div>
  );
}
