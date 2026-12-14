"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatNumber } from "@/lib/format";

export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

/** Paging that the API does; the table shows `rows` as the current page. */
export interface DataTablePaging {
  /** 1-based. */
  page: number;
  pageSize: number;
  /** Rows across all pages. */
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export function DataTablePagination({
  page,
  pageSize,
  total,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  onPageChange,
  onPageSizeChange,
  summary,
}: {
  page: number;
  pageSize: number;
  total: number;
  pageSizeOptions?: number[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  /** Replaces the "N rows" text on the left, e.g. with a selection count. */
  summary?: React.ReactNode;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  // Keeps a size the caller passed in even when it isn't one of the options.
  const sizes = [...new Set([...pageSizeOptions, pageSize])].sort((a, b) => a - b);
  const items = Object.fromEntries(sizes.map((n) => [String(n), String(n)]));

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-3 text-sm">
      <span className="text-muted-foreground tabular-nums">{summary ?? `${formatNumber(total)} rows`}</span>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <span className="font-medium">Rows per page</span>
          <Select items={items} value={String(pageSize)} onValueChange={(value) => value && onPageSizeChange(Number(value))}>
            <SelectTrigger aria-label="Rows per page" className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sizes.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <span className="font-medium tabular-nums">
          Page {formatNumber(page)} of {formatNumber(pageCount)}
        </span>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" aria-label="First page" disabled={page <= 1} onClick={() => onPageChange(1)}>
            <ChevronsLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next page"
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Last page"
            disabled={page >= pageCount}
            onClick={() => onPageChange(pageCount)}
          >
            <ChevronsRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
