"use client";

import { toast } from "sonner";

import { IncidentDuration, IncidentStateBadge, SeverityBadge } from "@/components/incidents/incidents-table";
import { DetailFields, DetailSection, DetailSheet } from "@/components/shared/detail-sheet";
import { ActivityList, NoteThread } from "@/components/shared/note-thread";
import { SlaBadge } from "@/components/shared/sla-badge";
import { StepActions } from "@/components/shared/step-actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { INCIDENT_STATES, SEVERITY_LABELS, SOURCE_LABELS } from "@/config/incidents";
import { useAddIncidentNote, useAdvanceIncident, useIncident } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { formatDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { IncidentDetailResponse, IncidentState } from "@/types/incidents";

const message = (err: unknown) => (err instanceof AuthApiError ? err.message : "Something went wrong. Please try again.");

const STEP_NAMES: Record<IncidentState, string> = {
  OPEN: "Opened",
  ACKNOWLEDGED: "Acknowledged",
  FIXING: "Fixing",
  VERIFYING: "Verifying",
  ROOT_CAUSE: "Root cause",
  CLOSED: "Closed",
};

/** Where the incident is in its life, as a row of steps. Fixing is skipped when the first fix holds. */
function StepTrack({ state }: { state: IncidentState }) {
  const steps = INCIDENT_STATES.filter((s) => s !== "FIXING" || state === "FIXING");
  const at = steps.indexOf(state);
  return (
    <ol className="flex items-center gap-1" aria-label="Progress">
      {steps.map((s, i) => (
        <li key={s} className="flex flex-1 flex-col gap-1.5" aria-current={i === at ? "step" : undefined}>
          <span className={cn("h-1.5 rounded-full", i <= at ? "bg-primary" : "bg-muted")} />
          <span className={cn("text-[11px]", i === at ? "font-semibold text-foreground" : "text-muted-foreground")}>
            {STEP_NAMES[s]}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Body({ detail, canNote }: { detail: IncidentDetailResponse; canNote: boolean }) {
  const { incident } = detail;
  const advance = useAdvanceIncident();
  const addNote = useAddIncidentNote();
  const notes = incident.timeline.filter((l) => l.action === "Note");
  const history = incident.timeline.filter((l) => l.action !== "Note");

  return (
    <>
      <StepTrack state={incident.state} />
      {incident.ackSla && <SlaBadge clock={incident.ackSla} />}

      <StepActions
        key={incident.state}
        steps={detail.actions}
        danger={["notFixed"]}
        hint={(id) =>
          id === "rootCause" && (
            <p className="text-sm text-muted-foreground">The root cause closes the incident and shows on its record.</p>
          )
        }
        onRun={async (action, note) => {
          try {
            await advance.mutateAsync({ id: incident.id, action, note });
          } catch (err) {
            throw new Error(message(err));
          }
          toast.success(`${incident.id}: ${detail.actions.find((a) => a.id === action)?.label.toLowerCase()}`);
        }}
      />

      <DetailFields
        fields={[
          { label: "Severity", value: SEVERITY_LABELS[incident.severity] },
          { label: "Duration", value: <IncidentDuration i={incident} /> },
          { label: "Owner", value: incident.owner?.name ?? "Nobody yet" },
          { label: "Source", value: SOURCE_LABELS[incident.source] },
          { label: "API", value: incident.api?.name ?? null },
          { label: "Partner", value: incident.partner },
          { label: "Opened", value: `${formatDateTime(incident.openedAt)} by ${incident.openedBy}`, wide: true },
          { label: "Acknowledged", value: incident.acknowledgedAt ? formatDateTime(incident.acknowledgedAt) : null },
          { label: "Fix verified", value: incident.resolvedAt ? formatDateTime(incident.resolvedAt) : null },
        ]}
      />

      <DetailSection title="Impact">
        <p className="text-sm leading-relaxed whitespace-pre-line">{incident.impact}</p>
      </DetailSection>

      {incident.rootCause && (
        <DetailSection title="Root cause">
          <p className="rounded-xl bg-muted px-4 py-3 text-sm leading-relaxed whitespace-pre-line">{incident.rootCause}</p>
        </DetailSection>
      )}

      <NoteThread
        title="Notes"
        notes={notes.map((n) => ({ id: n.id, by: n.by, text: n.note ?? "", at: n.at }))}
        placeholder="What was tried, what the partner said"
        empty="No notes yet."
        onAdd={canNote && incident.state !== "CLOSED" ? (text) => addNote.mutateAsync({ id: incident.id, text }) : undefined}
      />
      <ActivityList title="Timeline" lines={history} />
    </>
  );
}

export function IncidentSheet({ id, canNote, onClose }: { id: string | null; canNote: boolean; onClose: () => void }) {
  const query = useIncident(id);
  const incident = query.data?.incident;

  return (
    <DetailSheet
      open={!!id}
      onOpenChange={(open) => !open && onClose()}
      className="data-[side=right]:sm:max-w-xl"
      title={incident?.title ?? id ?? "Incident"}
      badge={
        incident && (
          <>
            <SeverityBadge severity={incident.severity} />
            <IncidentStateBadge state={incident.state} />
          </>
        )
      }
      description={incident?.id}
    >
      {query.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : query.error ? (
        <Alert variant="destructive">
          <AlertDescription>{message(query.error)}</AlertDescription>
        </Alert>
      ) : (
        query.data && <Body detail={query.data} canNote={canNote} />
      )}
    </DetailSheet>
  );
}
