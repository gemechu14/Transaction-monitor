import { authFetch } from "@/lib/api/auth-client";
import type { ImpactParams, ImpactResponse, NewMilestonePayload } from "@/types/impact";

/** What the team delivered and kept running over the last `days` full days, or a from..to range. */
export function getImpact(params: ImpactParams): Promise<ImpactResponse> {
  const search = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  return authFetch(`/api/impact?${search}`);
}

export function addMilestone(payload: NewMilestonePayload): Promise<{ id: string }> {
  return authFetch("/api/milestones", { method: "POST", body: JSON.stringify(payload) });
}

export function deleteMilestone(id: string): Promise<{ ok: true }> {
  return authFetch(`/api/milestones/${encodeURIComponent(id)}`, { method: "DELETE" });
}
