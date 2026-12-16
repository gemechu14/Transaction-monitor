"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { Boxes } from "lucide-react";

import { ConsumerAppCard, ConsumerAppCardSkeleton } from "@/components/integration/consumer-app-card";
import { ApiStageBadge } from "@/components/integration/api-stage-badge";
import { ConsumerAppSheet } from "@/components/integration/consumer-app-sheet";
import { DetailSection } from "@/components/shared/detail-sheet";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { APP_KIND_LABELS, APP_KINDS, type AppKind } from "@/config/app-kinds";
import { useApiCatalog, useChannelInfo, useDailyTransactionsBySource, useMe, useSearchParamsState } from "@/hooks";
import { buildConsumerApps } from "@/lib/consumer-apps";
import { formatDateRangeLabel, getLastNDays } from "@/lib/date";

const PERIOD_DAYS = 30;

type KindFilter = "all" | AppKind;

function ConsumerAppsBody() {
  const [params, update] = useSearchParamsState();
  const [range] = useState(() => getLastNDays(PERIOD_DAYS));
  const daily = useDailyTransactionsBySource(range);
  const channelInfo = useChannelInfo();
  const me = useMe();
  const catalog = useApiCatalog();

  const kindParam = params.get("kind");
  const kind: KindFilter = APP_KINDS.includes(kindParam as AppKind) ? (kindParam as AppKind) : "all";
  const apps = buildConsumerApps(daily.bySource, range, channelInfo.data);
  const shown = apps.filter((app) => kind === "all" || app.kind === kind);
  const open = apps.find((app) => app.source === params.get("open"));
  const isPending = daily.isPending && apps.every((app) => !app.loaded);
  const usedApis = open ? (catalog.data?.apis ?? []).filter((api) => api.consumers.includes(open.source)) : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base font-bold text-foreground sm:text-lg">Consumer apps</h1>
            <Badge variant="success">Live WSO2 data</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Every internal and external app that calls the team&apos;s APIs, last {PERIOD_DAYS} days (
            {formatDateRangeLabel(range)})
          </p>
        </div>
        <ToggleGroup
          variant="outline"
          aria-label="Show apps"
          value={[kind]}
          onValueChange={(value) => {
            const next = value[0] as KindFilter | undefined;
            if (next) update({ kind: next === "all" ? null : next });
          }}
        >
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          {APP_KINDS.map((k) => (
            <ToggleGroupItem key={k} value={k}>
              {APP_KIND_LABELS[k]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {daily.error && (
        <QueryErrorAlert
          title="Some apps couldn't load"
          error={daily.error}
          isRetrying={daily.isFetching}
          onRetry={daily.refetchFailed}
        />
      )}

      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {isPending
          ? Array.from({ length: 6 }).map((_, i) => <ConsumerAppCardSkeleton key={i} />)
          : shown.map((app) => (
              <ConsumerAppCard
                key={app.source}
                app={app}
                selected={app.source === open?.source}
                onOpen={() => update({ open: app.source })}
              />
            ))}
      </div>

      {!isPending && !shown.length && (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <Boxes className="size-6 text-muted-foreground" />
            <p className="font-medium text-foreground">No {kind === "all" ? "" : `${APP_KIND_LABELS[kind].toLowerCase()} `}apps</p>
            <p className="text-sm text-muted-foreground">
              Set each channel&apos;s consumer app kind in Settings, under Channels.
            </p>
          </CardContent>
        </Card>
      )}

      <ConsumerAppSheet
        app={open}
        info={open && channelInfo.data?.[open.source]}
        periodLabel={`Last ${PERIOD_DAYS} days`}
        canEdit={me.data?.user.role === "ADMIN"}
        onClose={() => update({ open: null })}
      >
        <DetailSection title="APIs used">
          {usedApis.length ? (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {usedApis.map((api) => (
                <li key={api.id}>
                  <Link
                    href={`/api-catalog?open=${api.id}`}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm hover:bg-muted"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-foreground">
                        {api.name} <span className="font-normal text-muted-foreground">{api.version}</span>
                      </span>
                      <span className="block truncate font-mono text-xs text-muted-foreground">{api.context}</span>
                    </span>
                    <ApiStageBadge stage={api.stage} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              {catalog.isPending ? "Loading…" : "No API in the catalog lists this app yet."}
            </p>
          )}
        </DetailSection>
      </ConsumerAppSheet>
    </div>
  );
}

export default function ConsumerAppsPage() {
  return (
    <Suspense>
      <ConsumerAppsBody />
    </Suspense>
  );
}
