"use client";

import { useState, type DragEvent } from "react";
import { ArrowRightLeft, CalendarDays } from "lucide-react";

import { OverdueBadge, RequestFrom } from "@/components/integration/request-badges";
import { MemberAvatar } from "@/components/team/team-badges";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { REQUEST_TYPE_LABELS } from "@/config/request-stages";
import { formatAddisDate, formatDateLabel } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { BoardColumn, BoardRequest, BoardResponse } from "@/types/integration";

const DRAG_TYPE = "text/request-id";

/** One project: the request, who asked, who owns it and when it is due. */
function ProjectCard({
  request,
  columns,
  onOpen,
  onMove,
}: {
  request: BoardRequest;
  columns: BoardResponse["columns"];
  onOpen: () => void;
  onMove: (column: BoardColumn) => void;
}) {
  const targets = columns.filter((c) => c.id !== request.column && request.columns.includes(c.id));
  return (
    <article
      draggable={request.canMove}
      onDragStart={(e) => e.dataTransfer.setData(DRAG_TYPE, request.id)}
      className={cn(
        "space-y-3 rounded-xl border border-border bg-card p-3.5 shadow-[0_1px_2px_rgba(15,23,43,0.04)]",
        request.canMove && "cursor-grab active:cursor-grabbing",
        request.column === "done" && "opacity-70",
      )}
    >
      <Button
        variant="ghost"
        onClick={onOpen}
        className="h-auto w-full flex-col items-start gap-0.5 p-0 text-left font-normal whitespace-normal hover:bg-transparent"
      >
        <span className="text-sm font-semibold text-foreground">{request.title}</span>
        <span className="text-xs text-muted-foreground">
          {request.id}, {REQUEST_TYPE_LABELS[request.type]}
        </span>
      </Button>
      <RequestFrom request={request} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2 text-sm">
          {request.owner && <MemberAvatar id={request.owner.id} name={request.owner.name} size="sm" />}
          <span className="truncate">{request.owner?.name}</span>
        </span>
        {request.canMove && targets.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Move ${request.id}`} />}>
              <ArrowRightLeft />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Move to</DropdownMenuLabel>
                {targets.map((c) => (
                  <DropdownMenuItem key={c.id} onClick={() => onMove(c.id)}>
                    {c.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {(request.assignedAt || request.targetDate || request.estimateHours) && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {request.assignedAt && <span>Assigned {formatAddisDate(request.assignedAt)}</span>}
          {request.targetDate && (
            <span className="flex items-center gap-1" title="Target date">
              <CalendarDays className="size-3.5" />
              Due {formatDateLabel(request.targetDate)}
            </span>
          )}
          {request.estimateHours && <span>{request.estimateHours} h</span>}
          {request.overdue && <OverdueBadge />}
        </div>
      )}
    </article>
  );
}

/**
 * Assigned requests by delivery stage. Dragging a card, or "Move to", moves the
 * request itself; a column a request's flow doesn't have refuses the drop.
 */
export function ProjectBoard({
  board,
  rows,
  isLoading,
  onOpen,
  onMove,
}: {
  board?: BoardResponse;
  rows: BoardRequest[];
  isLoading: boolean;
  onOpen: (r: BoardRequest) => void;
  onMove: (r: BoardRequest, column: BoardColumn) => void;
}) {
  const [over, setOver] = useState<BoardColumn | null>(null);

  if (isLoading || !board) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-2">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-80 w-72 shrink-0 rounded-2xl" />
        ))}
      </div>
    );
  }

  function drop(e: DragEvent, column: BoardColumn) {
    e.preventDefault();
    setOver(null);
    const request = rows.find((r) => r.id === e.dataTransfer.getData(DRAG_TYPE));
    if (request && request.canMove && request.column !== column && request.columns.includes(column)) onMove(request, column);
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-2" role="list" aria-label="Project board">
      {board.columns.map((column) => {
        const cards = rows.filter((r) => r.column === column.id);
        return (
          <section
            key={column.id}
            role="listitem"
            aria-label={`${column.label}, ${cards.length} projects`}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(column.id);
            }}
            onDragLeave={() => setOver((o) => (o === column.id ? null : o))}
            onDrop={(e) => drop(e, column.id)}
            className={cn(
              "flex w-72 shrink-0 flex-col gap-3 rounded-2xl bg-muted/40 p-3 transition-colors",
              over === column.id && "bg-primary-soft ring-2 ring-primary/40",
            )}
          >
            <header className="flex min-h-8 items-center gap-2 px-1">
              <h3 className="text-sm font-semibold text-foreground">{column.label}</h3>
              <span className="text-sm text-muted-foreground tabular-nums">({cards.length})</span>
            </header>
            {cards.map((r) => (
              <ProjectCard key={r.id} request={r} columns={board.columns} onOpen={() => onOpen(r)} onMove={(c) => onMove(r, c)} />
            ))}
            {!cards.length && (
              <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                {column.id === "done" ? `Nothing finished in the last ${board.doneDays} days` : "Nothing here"}
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
