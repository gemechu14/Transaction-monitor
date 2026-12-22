"use client";

import type { ReactNode } from "react";

import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { SettingsSectionForm, type FieldSpec, type SwitchSpec } from "@/components/settings/settings-section-form";
import { Skeleton } from "@/components/ui/skeleton";
import { SCORE_CRITERIA } from "@/config/request-stages";
import { useHubSettings } from "@/hooks";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { HubSettings } from "@/types/settings";

/** Loads the settings once for whichever tab is open. */
function WithSettings({ children }: { children: (s: HubSettings) => ReactNode }) {
  const query = useHubSettings();
  if (query.error) {
    return (
      <QueryErrorAlert title="Settings couldn't load" error={query.error} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
    );
  }
  if (!query.data) return <Skeleton className="h-80 w-full rounded-2xl" />;
  return <div className="space-y-4">{children(query.data.settings)}</div>;
}

const BRANDING_FIELDS: FieldSpec[] = [
  { key: "productName", label: "Product name", type: "text", hint: "Shown in the header and on exports." },
  { key: "team", label: "Team", type: "text" },
  { key: "company", label: "Company", type: "text" },
  { key: "process", label: "Process", type: "text" },
  { key: "subProcess", label: "Sub-process", type: "text", wide: true },
];

const SESSION_FIELDS: FieldSpec[] = [
  { key: "idleMinutes", label: "Lock after being idle for", unit: "minutes" },
  { key: "exportRetentionDays", label: "Keep exports for", unit: "days" },
  { key: "backgroundExportRows", label: "Export in the background above", unit: "rows", hint: "Bigger exports are prepared and downloaded later." },
];

const MODULE_SWITCHES: SwitchSpec[] = [
  { group: "modules", key: "value", label: "Value", hint: "Team impact and the value pages" },
  { group: "modules", key: "integration", label: "Integration", hint: "Requests, API catalog and consumer apps" },
  { group: "modules", key: "team", label: "Team", hint: "Task board, directives and members" },
  { group: "modules", key: "operations", label: "Operations", hint: "Incidents and reports" },
];

export function BrandingTab() {
  return (
    <WithSettings>
      {(s) => (
          <SettingsSectionForm
            key={JSON.stringify(s.branding)}
            section="branding"
            saved={s.branding}
            title="Team and branding"
            description="Who runs the hub, the session lock and exports, and which sections show in the sidebar."
            fields={[...BRANDING_FIELDS, ...SESSION_FIELDS]}
            switches={MODULE_SWITCHES}
          />
      )}
    </WithSettings>
  );
}

export function SlaTab() {
  return (
    <WithSettings>
      {(s) => (
        <>
          <SettingsSectionForm
            key={JSON.stringify(s.sla)}
            section="sla"
            saved={s.sla}
            title="Service levels"
            description="How fast the team commits to answer requests, exceptions and incidents."
            fields={[
              { key: "triageHours", label: "Triage a new request within", unit: "hours" },
              { key: "decisionHours", label: "Decide on a request within", unit: "hours" },
              { key: "exceptionHours", label: "Handle an exception within", unit: "hours" },
              { key: "incidentAckMinutes", label: "Acknowledge an incident within", unit: "minutes" },
            ]}
          />
          <SettingsSectionForm
            key={JSON.stringify(s.thresholds)}
            section="thresholds"
            saved={s.thresholds}
            title="Alert thresholds"
            description="When an API or channel counts as unhealthy."
            fields={[
              { key: "successRate", label: "Alert when success rate falls below", unit: "%" },
              { key: "latencyMs", label: "Alert when response time is above", unit: "ms" },
              { key: "failureBurst", label: "Failures in a row that count as a burst", unit: "failures" },
            ]}
          />
        </>
      )}
    </WithSettings>
  );
}

/** The four weights and their live total; saving re-scores the request queue. */
export function WeightsTab() {
  return (
    <WithSettings>
      {(s) => (
        <SettingsSectionForm
          key={JSON.stringify(s.weights)}
          section="weights"
          saved={s.weights}
          title="Priority weights"
          description="How much each criterion counts in a request's priority score. They must add up to 100."
          fields={SCORE_CRITERIA.map((c) => ({ key: c.key, label: c.label, unit: "%" }))}
          summary={(text) => {
            const total = SCORE_CRITERIA.reduce((sum, c) => sum + (Number(text[c.key]) || 0), 0);
            return (
              <div className="space-y-1.5">
                <div className="flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                  {SCORE_CRITERIA.map((c, i) => (
                    <span
                      key={c.key}
                      className={cn("h-full bg-primary", i > 0 && "border-l-2 border-card")}
                      style={{ width: `${Math.min(100, Number(text[c.key]) || 0)}%`, opacity: 1 - i * 0.2 }}
                    />
                  ))}
                </div>
                <p className={cn("text-sm tabular-nums", total === 100 ? "text-muted-foreground" : "font-medium text-destructive")}>
                  Total {formatNumber(total)} of 100
                  {total !== 100 && `, ${total > 100 ? "remove" : "add"} ${formatNumber(Math.abs(100 - total))}`}
                </p>
              </div>
            );
          }}
        />
      )}
    </WithSettings>
  );
}

export function MatchingTab() {
  return (
    <WithSettings>
      {(s) => (
        <SettingsSectionForm
          key={JSON.stringify(s.matching)}
          section="matching"
          saved={s.matching}
          title="Matching rules"
          description="How close two records must be to count as the same transaction when reconciling."
          fields={[
            { key: "amountTolerance", label: "Amounts may differ by up to", unit: "Birr", hint: "0 means amounts must match exactly." },
            { key: "timeToleranceMinutes", label: "Times may differ by up to", unit: "minutes" },
          ]}
        />
      )}
    </WithSettings>
  );
}

export function TargetsTab() {
  return (
    <WithSettings>
      {(s) => (
        <>
          <SettingsSectionForm
            key={JSON.stringify(s.targets)}
            section="targets"
            saved={s.targets}
            title="Targets"
            description="The team's monthly goals for value, volume and success rate."
            fields={[
              { key: "monthlyValue", label: "Monthly value", unit: "Birr" },
              { key: "monthlyVolume", label: "Monthly volume", unit: "transactions" },
              { key: "successRate", label: "Success rate", unit: "%" },
            ]}
          />
          <SettingsSectionForm
            key={JSON.stringify(s.effort)}
            section="effort"
            saved={s.effort}
            title="Effort saved"
            description="Used to estimate the hours and cost the integrations save compared with doing the work by hand."
            fields={[
              { key: "minutesPerTransaction", label: "Manual work per transaction", unit: "minutes" },
              { key: "automatedShare", label: "Share of that work automated", unit: "%" },
              { key: "hourlyCost", label: "Cost of an hour of staff time", unit: "Birr" },
            ]}
          />
        </>
      )}
    </WithSettings>
  );
}
