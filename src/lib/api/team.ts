import { authFetch } from "@/lib/api/auth-client";
import type { MemberUpdatePayload, MembersResponse, NewMemberPayload } from "@/types/team";

const json = (method: string, body?: unknown) => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });

/** The team with experience, workload, leave and the on-call rota. */
export function listMembers(): Promise<MembersResponse> {
  return authFetch("/api/team/members");
}

/** Admin only. Pre-approves their Coop email for sign-in and adds them to the team. */
export function registerMember(payload: NewMemberPayload): Promise<{ id: string }> {
  return authFetch("/api/team/members", json("POST", payload));
}

/** Admin only. `leave` replaces the whole list. */
export function updateMember(id: string, payload: MemberUpdatePayload): Promise<{ ok: true }> {
  return authFetch(`/api/team/members/${encodeURIComponent(id)}`, json("PATCH", payload));
}

export function deactivateMember(id: string, reason: string): Promise<{ ok: true }> {
  return authFetch(`/api/team/members/${encodeURIComponent(id)}/deactivate`, json("POST", { reason }));
}

export function reactivateMember(id: string): Promise<{ ok: true }> {
  return authFetch(`/api/team/members/${encodeURIComponent(id)}/reactivate`, json("POST", {}));
}

/** Admin only. Any day of the week can be given; the week runs Monday to Sunday. */
export function setOnCall(weekStart: string, memberId: string): Promise<{ weekStart: string }> {
  return authFetch("/api/team/on-call", json("PUT", { weekStart, memberId }));
}
