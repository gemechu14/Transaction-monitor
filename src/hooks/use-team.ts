import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  deactivateMember,
  getMember,
  listMembers,
  reactivateMember,
  registerMember,
  updateMember,
} from "@/lib/api/team";
import { queryKeys } from "@/lib/query-keys";
import type { MemberUpdatePayload, NewMemberPayload } from "@/types/team";

export function useMembers(options: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: queryKeys.members(), queryFn: listMembers, staleTime: 30_000, enabled: options.enabled });
}

/** One member's page: their profile, workload, projects and APIs. */
export function useMember(id: string) {
  return useQuery({ queryKey: queryKeys.member(id), queryFn: () => getMember(id), staleTime: 30_000 });
}

/** Every member change refreshes the members and anything else that shows workload. */
function useTeamMutation<A, R>(fn: (args: A) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.teamAll() }),
  });
}

export const useRegisterMember = () => useTeamMutation((p: NewMemberPayload) => registerMember(p));
export const useUpdateMember = () =>
  useTeamMutation(({ id, payload }: { id: string; payload: MemberUpdatePayload }) => updateMember(id, payload));
export const useDeactivateMember = () =>
  useTeamMutation(({ id, reason }: { id: string; reason: string }) => deactivateMember(id, reason));
export const useReactivateMember = () => useTeamMutation((id: string) => reactivateMember(id));
