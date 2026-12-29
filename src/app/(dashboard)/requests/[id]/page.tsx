"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { toast } from "sonner";

import { NewRequestDialog } from "@/components/integration/new-request-dialog";
import { RequestActionPanel } from "@/components/integration/request-action-panel";
import { RequestApis } from "@/components/integration/request-apis";
import { RequestStageBadge } from "@/components/integration/request-badges";
import { RequestFiles } from "@/components/integration/request-files";
import { RequestGates } from "@/components/integration/request-gates";
import { RequestIntake } from "@/components/integration/request-intake";
import { RequestProgress } from "@/components/integration/request-progress";
import {
  RequestComments,
  RequestHistory,
  RequestPriority,
  RequestStats,
  RequestSummary,
} from "@/components/integration/request-sheet";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { REQUEST_TYPE_LABELS } from "@/config/request-stages";
import { useRequest } from "@/hooks";
import { sourceLabel } from "@/lib/source-label";

/** A section of the page in its own card. Renders nothing when the section has nothing to show. */
function Block({ children }: { children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="space-y-5">{children}</CardContent>
    </Card>
  );
}

/**
 * Everything about one request on one page: the side panel on Requests shows only what the
 * current stage needs; this has every gate, API, file, the priority and the whole history.
 */
export default function RequestPage() {
  const { id } = useParams<{ id: string }>();
  const query = useRequest(id);
  const detail = query.data;
  const request = detail?.request;
  const isApi = request?.type === "NEW_API" || request?.type === "CHANGE_API";
  const [editing, setEditing] = useState(false);

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" className="-ml-2" nativeButton={false} render={<Link href="/requests" />}>
        <ArrowLeft data-icon="inline-start" />
        Requests
      </Button>

      {query.error && !detail ? (
        <QueryErrorAlert title="This request couldn't load" error={query.error} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
      ) : !detail || !request ? (
        <div className="space-y-4">
          <Skeleton className="h-12 w-96" />
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : (
        <>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-foreground sm:text-xl">{request.title}</h1>
              <RequestStageBadge stage={request.stage} />
              {detail.canEdit && (
                <Button variant="outline" size="sm" className="ml-auto" onClick={() => setEditing(true)}>
                  <Pencil data-icon="inline-start" />
                  Edit
                </Button>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {request.id}, {REQUEST_TYPE_LABELS[request.type]}, from {request.requesterOrg ?? request.requester.name}
              {request.source && ` for ${sourceLabel(request.source)}`}
            </p>
          </div>

          {editing && detail.canEdit && (
            <NewRequestDialog
              editing={request}
              onClose={() => setEditing(false)}
              onCreated={() => {
                toast.success(`${request.id} updated`);
                setEditing(false);
              }}
            />
          )}

          <Block>
            <RequestProgress flow={detail.flow} stage={request.stage} returnStage={request.returnStage} />
            <RequestStats detail={detail} />
          </Block>

          <div className="grid items-start gap-4 xl:grid-cols-[1fr_380px]">
            <div className="min-w-0 space-y-4">
              {detail.actions.length > 0 && <RequestActionPanel key={`${request.id}-${request.stage}`} detail={detail} />}
              <Block>
                <RequestSummary detail={detail} />
              </Block>
              {isApi && (
                <Block>
                  <RequestIntake detail={detail} />
                </Block>
              )}
              {detail.gates.length > 0 && (
                <Block>
                  <RequestGates detail={detail} />
                </Block>
              )}
              <Block>
                <RequestApis detail={detail} />
              </Block>
              <Block>
                <RequestFiles detail={detail} />
              </Block>
            </div>

            {/* Stays in view while the longer main column scrolls, and scrolls on its own when taller than the screen. */}
            <div className="menu-scroll min-w-0 space-y-4 xl:sticky xl:top-0 xl:max-h-[calc(100dvh-8rem)] xl:overflow-y-auto xl:pr-1">
              {request.scoreInput && (
                <Block>
                  <RequestPriority detail={detail} />
                </Block>
              )}
              <Block>
                <RequestComments detail={detail} />
              </Block>
              <Block>
                <RequestHistory detail={detail} />
              </Block>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
