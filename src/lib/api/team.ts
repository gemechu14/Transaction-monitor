import { authFetch } from "@/lib/api/auth-client";
import type { MemberDetailResponse, MemberUpdatePayload, MembersResponse, NewMemberPayload } from "@/types/team";

const json = (method: string, body?: unknown) => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });

/** The team with experience, workload and leave. */
export function listMembers(): Promise<MembersResponse> {
  return authFetch("/api/team/members");
}

/** One member with every project and API they own. */
export function getMember(id: string): Promise<MemberDetailResponse> {
  return authFetch(`/api/team/members/${encodeURIComponent(id)}`);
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
