"use client";

import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DebouncedInput } from "@/components/shared/debounced-input";

/**
 * The search box every table's toolbar starts with. It grows to fill the row,
 * so the filters after it and the column menu line up the same on every page.
 * `onChange` fires once the user stops typing.
 */
export function DataTableSearch({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Names the box for screen readers, e.g. "Search requests". */
  label: string;
}) {
  return (
    <div className="relative max-w-md min-w-0 flex-1 basis-60">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <DebouncedInput
        type="search"
        aria-label={label}
        placeholder={placeholder}
        className="pl-9"
        value={value}
        onCommit={onChange}
        delay={250}
      />
    </div>
  );
}

/** Resets a table's search and filters. Only shown while one of them is set. */
export function DataTableClear({ show, onClear }: { show: boolean; onClear: () => void }) {
  if (!show) return null;
  return (
    <Button variant="ghost" onClick={onClear}>
      <X data-icon="inline-start" />
      Clear
    </Button>
  );
}
