"use client";

import { Suspense } from "react";
import { Activity, AppWindow, Clock, Rocket, Timer, Wrench } from "lucide-react";

import { ApiStagesCard, formatUptime, StatTile } from "@/components/impact/impact-stats";
import { DeliveredCard } from "@/components/impact/delivered-card";
import { MilestonesCard } from "@/components/impact/milestones-card";
import { ValueSection } from "@/components/impact/value-section";
import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatMinutes } from "@/config/incidents";
import { IMPACT_RANGES } from "@/config/impact";
import { useImpact, useSearchParamsState } from "@/hooks";
import { formatDateRangeLabel } from "@/lib/date";
import { formatNumber } from "@/lib/format";

function TeamImpactBody() {
  const [params, update] = useSearchParamsState();
  const days = IMPACT_RANGES.find((r) => String(r.days) === params.get("days"))?.days ?? 30;
  const impact = useImpact({ days });
  const data = impact.data;
  const loading = impact.isPending;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-base font-bold text-foreground sm:text-lg">Team impact</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            What the integration team delivered and kept running
            {data && <>, {formatDateRangeLabel(data.range)}</>}.
          </p>
        </div>
        <ToggleGroup
          variant="outline"
          aria-label="Period"
          value={[String(days)]}
          onValueChange={(v) => v[0] && update({ days: v[0] === "30" ? null : v[0] })}
        >
          {IMPACT_RANGES.map((r) => (
            <ToggleGroupItem key={r.days} value={String(r.days)} className="aria-pressed:bg-primary-soft aria-pressed:text-primary-strong">
              {r.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {impact.error && (
        <QueryErrorAlert title="Team impact couldn't load" error={impact.error} isRetrying={impact.isFetching} onRetry={() => void impact.refetch()} />
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatTile
          label="APIs in production"
          icon={<Rocket />}
          isLoading={loading}
          value={data && formatNumber(data.apis.production)}
          hint={data && `${formatNumber(data.apis.inDelivery)} more in design, build or testing`}
        />
        <StatTile
          label="Apps served"
          icon={<AppWindow />}
          isLoading={loading}
          value={data && formatNumber(data.apps.enabled)}
          hint={data && `${formatNumber(data.apps.internal)} internal, ${formatNumber(data.apps.external)} external`}
        />
        <StatTile
          label="Uptime"
          icon={<Activity />}
          isLoading={loading}
          tone={data && data.uptime < 0.999 ? "bad" : "good"}
          value={data && formatUptime(data.uptime)}
          hint={data && (data.downMinutes ? `${formatMinutes(data.downMinutes)} of SEV1 or SEV2 downtime` : "No SEV1 or SEV2 downtime")}
        />
        <StatTile
          label="Incidents resolved"
          icon={<Wrench />}
          isLoading={loading}
          value={data && formatNumber(data.incidents.resolved)}
          hint={
            data &&
            (data.incidents.averageHours === null ? "None in this period" : `${data.incidents.averageHours} h on average to fix`)
          }
        />
        <StatTile
          label="Requests delivered"
          icon={<Clock />}
          isLoading={loading}
          value={data && formatNumber(data.delivery.requestsDelivered)}
          hint={data && `${formatNumber(data.delivery.tasksCompleted)} tasks finished`}
        />
        <StatTile
          label="Time to deliver"
          icon={<Timer />}
          isLoading={loading}
          value={data && (data.delivery.averageDays === null ? "–" : `${formatNumber(data.delivery.averageDays)} days`)}
          hint="From request to closed, on average"
        />
      </div>

      <ValueSection value={data?.value} isLoading={loading} />

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="space-y-4">
          <ApiStagesCard apis={data?.apis} isLoading={loading} />
          <DeliveredCard delivery={data?.delivery} isLoading={loading} />
        </div>
        <MilestonesCard milestones={data?.milestones} canAdd={!!data?.canAddMilestone} isLoading={loading} />
      </div>
    </div>
  );
}

export default function TeamImpactPage() {
  return (
    <Suspense>
      <TeamImpactBody />
    </Suspense>
  );
}
