"use client";

import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
    <div className="relative min-w-[200px] flex-1">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <DebouncedInput
        type="search"
        aria-label={label}
        placeholder={placeholder}
        className="pl-8"
        value={value}
        onCommit={onChange}
        delay={250}
      />
    </div>
  );
}

/**
 * One filter as a dropdown, e.g. "All stages". `items` maps each value to its
 * label; the first entry is the "all" choice.
 */
export function DataTableFilter<V extends string>({
  label,
  items,
  value,
  onChange,
  className = "w-40",
}: {
  /** Names the dropdown for screen readers, e.g. "Stage". */
  label: string;
  items: Record<V, string>;
  value: V;
  onChange: (value: V) => void;
  className?: string;
}) {
  return (
    <Select items={items} value={value} onValueChange={(next) => next !== null && onChange(next as V)}>
      <SelectTrigger className={className} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.entries(items) as [V, string][]).map(([v, text]) => (
          <SelectItem key={v} value={v}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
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
