"use client";

import type { ReactNode } from "react";

import { QueryErrorAlert } from "@/components/shared/query-error-alert";
import { SettingsSectionForm, type FieldSpec, type SwitchSpec } from "@/components/settings/settings-section-form";
import { Skeleton } from "@/components/ui/skeleton";
import { useHubSettings } from "@/hooks";
import type { HubSettings } from "@/types/settings";

/** Loads the settings once for whichever tab is open. */
function WithSettings({ children }: { children: (s: HubSettings) => ReactNode }) {
  const query = useHubSettings();
  if (query.error) {
    return (
      <QueryErrorAlert title="Settings couldn't load" error={query.error} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
    );
  }
  if (!query.data) return <Skeleton className="m-6 h-72 rounded-xl" />;
  return <div className="divide-y divide-border">{children(query.data.settings)}</div>;
}

const BRANDING_FIELDS: FieldSpec[] = [
  { key: "productName", label: "Product name", type: "text" },
  { key: "team", label: "Team", type: "text" },
  { key: "company", label: "Company", type: "text" },
  { key: "process", label: "Process", type: "text" },
  { key: "subProcess", label: "Sub-process", type: "text" },
  { key: "idleMinutes", label: "Idle sign-out", unit: "minutes" },
  { key: "exportRetentionDays", label: "Keep export files", unit: "days" },
  { key: "backgroundExportRows", label: "Background export above", unit: "rows" },
];

const MODULE_SWITCHES: SwitchSpec[] = [
  { group: "modules", key: "value", label: "Value", hint: "Team impact and the value pages" },
  { group: "modules", key: "integration", label: "Integration", hint: "Requests and API catalog" },
  { group: "modules", key: "team", label: "Team", hint: "Project board and members" },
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
            fields={BRANDING_FIELDS}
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
            showHeader
            title="Service levels"
            description="How fast the team commits to answer requests and exceptions."
            fields={[
              { key: "triageHours", label: "Triage a request within", unit: "hours" },
              { key: "decisionHours", label: "Decide on a request within", unit: "hours" },
              { key: "exceptionHours", label: "Handle an exception within", unit: "hours", hint: "Used once reconciliation runs on live data." },
            ]}
          />
          <SettingsSectionForm
            key={JSON.stringify(s.thresholds)}
            section="thresholds"
            saved={s.thresholds}
            showHeader
            title="Alert thresholds"
            description="When an API or channel counts as unhealthy. Saved now; alerts start once WSO2 reports failures and response times."
            fields={[
              { key: "successRate", label: "Alert below success rate", unit: "%" },
              { key: "latencyMs", label: "Alert above response time", unit: "ms" },
              { key: "failureBurst", label: "Failures in a row for a burst", unit: "failures" },
            ]}
          />
        </>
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
          showHeader
          title="Matching rules"
          description="How close two records must be to count as the same transaction when reconciling. Saved now; used once reconciliation runs on live data."
          fields={[
            { key: "amountTolerance", label: "Amount tolerance", unit: "Birr", hint: "0 means amounts must match exactly." },
            { key: "timeToleranceMinutes", label: "Time tolerance", unit: "minutes" },
          ]}
        />
      )}
    </WithSettings>
  );
}
