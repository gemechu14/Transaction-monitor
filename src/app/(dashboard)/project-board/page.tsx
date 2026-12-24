"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { ClipboardList, Search, User } from "lucide-react";
import { toast } from "sonner";

import { ProjectBoard } from "@/components/integration/project-board";
import { RequestSheet } from "@/components/integration/request-sheet";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useBoard, useMe, useMoveRequest, useSearchParamsState } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { formatNumber } from "@/lib/format";

function ProjectBoardBody() {
  const [params, update] = useSearchParamsState();
  const board = useBoard();
  const me = useMe();
  const move = useMoveRequest();
  const [search, setSearch] = useState("");

  const myId = me.data?.user.userId;
  const mine = params.get("mine") === "1";
  const text = search.trim().toLowerCase();
  const rows = (board.data?.rows ?? []).filter(
    (r) =>
      (!mine || r.owner?.id === myId) &&
      (!text || [r.id, r.title, r.requesterOrg, r.requester.name, r.owner?.name].join(" ").toLowerCase().includes(text)),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-base font-bold text-foreground sm:text-lg">Project board</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every assigned request, by where it is. Move a card and the request moves with it.
          </p>
        </div>
        <Button variant="outline" nativeButton={false} render={<Link href="/requests" />}>
          <ClipboardList data-icon="inline-start" />
          Requests to assign
        </Button>
      </div>

      {board.error && !board.data ? (
        <QueryErrorAlert title="The board couldn't load" error={board.error} isRetrying={board.isFetching} onRetry={() => void board.refetch()} />
      ) : (
        <>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search projects"
              placeholder="Request, team, company or owner"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button variant={mine ? "secondary" : "ghost"} aria-pressed={mine} onClick={() => update({ mine: mine ? null : "1" })}>
            <User data-icon="inline-start" />
            Mine
          </Button>
          <span className="text-sm text-muted-foreground tabular-nums sm:ml-auto">{formatNumber(rows.length)} projects</span>
        </CardContent>
      </Card>

      <ProjectBoard
        board={board.data}
        rows={rows}
        isLoading={board.isPending}
        onOpen={(r) => update({ open: r.id })}
        onMove={(r, column) =>
          move.mutate(
            { id: r.id, column },
            {
              onSuccess: () => toast.success(`${r.id} moved to ${board.data?.columns.find((c) => c.id === column)?.label}`),
              onError: (err) => toast.error(err instanceof AuthApiError ? err.message : "That didn't move. Please try again."),
            },
          )
        }
      />

      <RequestSheet id={params.get("open")} onClose={() => update({ open: null })} />
        </>
      )}
    </div>
  );
}

export default function ProjectBoardPage() {
  return (
    <Suspense>
      <ProjectBoardBody />
    </Suspense>
  );
}
