"use client";

import { Ellipsis, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface DataTableRowAction<T> {
  label: string;
  icon?: LucideIcon;
  onSelect: (row: T) => void;
  /** Red, for actions like delete or disable. */
  destructive?: boolean;
  /** Leaves the action out for this row. */
  hidden?: (row: T) => boolean;
}

/** The "⋯" menu at the end of a row. */
export function DataTableRowActions<T>({
  row,
  actions,
  rowLabel,
}: {
  row: T;
  actions: DataTableRowAction<T>[];
  /** Names the row for screen readers, e.g. "Actions for CoopRemit". */
  rowLabel: string;
}) {
  const shown = actions.filter((action) => !action.hidden?.(row));
  if (shown.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${rowLabel}`} />}
      >
        <Ellipsis />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        {shown.map((action) => (
          <DropdownMenuItem
            key={action.label}
            variant={action.destructive ? "destructive" : "default"}
            onClick={() => action.onSelect(row)}
          >
            {action.icon && <action.icon />}
            {action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
