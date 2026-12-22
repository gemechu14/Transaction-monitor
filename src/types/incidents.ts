import type { ActivityLine } from "@/components/shared/note-thread";
import type { SlaClock } from "@/types/sla";

export type IncidentSeverity = "SEV1" | "SEV2" | "SEV3" | "SEV4";
export type IncidentState = "OPEN" | "ACKNOWLEDGED" | "FIXING" | "VERIFYING" | "ROOT_CAUSE" | "CLOSED";
export type IncidentSource = "REPORTED" | "THRESHOLD_ALERT";
export type IncidentActionId = "acknowledge" | "fixed" | "verified" | "notFixed" | "rootCause";

export interface IncidentAction {
  id: IncidentActionId;
  label: string;
  to: IncidentState;
  /** Shortest note the step takes; 0 means optional. */
  minNote: number;
  notePrompt: string;
  managerOnly: boolean;
}

export interface Incident {
  /** "INC-7" */
  id: string;
  number: number;
  title: string;
  severity: IncidentSeverity;
  state: IncidentState;
  stateLabel: string;
  source: IncidentSource;
  api: { id: string; name: string } | null;
  partner: string | null;
  impact: string;
  rootCause: string | null;
  owner: { id: string; name: string } | null;
  openedBy: string;
  openedAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  /** Minutes from opening to the verified fix; null while it is still running. */
  durationMinutes: number | null;
  runningMinutes: number | null;
  timeline: ActivityLine[];
  /** Counts down until it is acknowledged; null after. */
  ackSla: SlaClock | null;
  actions: IncidentAction[];
}

interface Named {
  id: string;
  name: string;
}

export interface IncidentsResponse {
  rows: Incident[];
  apis: Named[];
  members: Named[];
  onCall: Named | null;
  canReport: boolean;
  /** Open incidents nobody acknowledged within the SLA. */
  ackOverdue: number;
}

export interface IncidentDetailResponse {
  incident: Omit<Incident, "actions">;
  actions: IncidentAction[];
}

export interface NewIncidentPayload {
  title: string;
  severity: IncidentSeverity;
  apiId: string | null;
  partner: string | null;
  impact: string;
  ownerId: string | null;
}
