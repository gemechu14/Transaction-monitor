"use client";

import { Settings2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** "Columns" menu: a checkbox per column that can be hidden. */
export function DataTableColumnMenu({
  columns,
  hidden,
  onToggle,
}: {
  columns: { key: string; header: string }[];
  hidden: ReadonlySet<string>;
  onToggle: (key: string, visible: boolean) => void;
}) {
  // At least one column stays visible.
  const visibleCount = columns.filter((column) => !hidden.has(column.key)).length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
        <Settings2 />
        Columns
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Show columns</DropdownMenuLabel>
          {columns.map((column) => {
            const visible = !hidden.has(column.key);
            return (
              <DropdownMenuCheckboxItem
                key={column.key}
                checked={visible}
                disabled={visible && visibleCount === 1}
                onCheckedChange={(checked) => onToggle(column.key, checked)}
              >
                {column.header}
              </DropdownMenuCheckboxItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
