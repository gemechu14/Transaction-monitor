import type { ApiStage } from "@/types/integration";

export type MilestoneKind = "API" | "APP" | "PLATFORM" | "TEAM" | "RELIABILITY";

export interface Milestone {
  id: string;
  date: string;
  title: string;
  detail: string;
  kind: MilestoneKind;
  /** The member it is credited to. */
  by: string | null;
}

export interface ImpactResponse {
  range: { from: string; to: string; days: number };
  apis: { production: number; inDelivery: number; stages: { stage: ApiStage; count: number }[] };
  apps: { enabled: number; internal: number; external: number };
  /** 0..1, share of the range without SEV1 or SEV2 downtime. */
  uptime: number;
  downMinutes: number;
  incidents: { resolved: number; averageHours: number | null };
  delivery: {
    requestsDelivered: number;
    tasksCompleted: number;
    averageDays: number | null;
    inDeliveryNow: number;
    delivered: { id: string; title: string; owner: string | null; closedAt: string }[];
  };
  milestones: Milestone[];
  canAddMilestone: boolean;
}

export type ImpactParams = { days: number } | { from: string; to: string };

export interface NewMilestonePayload {
  title: string;
  detail: string;
  kind: MilestoneKind;
  date: string;
  byId: string | null;
}
