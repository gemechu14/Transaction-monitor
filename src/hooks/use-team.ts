import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  deactivateMember,
  listMembers,
  reactivateMember,
  registerMember,
  setOnCall,
  updateMember,
} from "@/lib/api/team";
import { queryKeys } from "@/lib/query-keys";
import type { MemberUpdatePayload, NewMemberPayload } from "@/types/team";

export function useMembers() {
  return useQuery({ queryKey: queryKeys.members(), queryFn: listMembers, staleTime: 30_000 });
}

/** Every member change refreshes the members and anything else that shows workload. */
function useTeamMutation<A>(fn: (args: A) => Promise<unknown>) {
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
export const useSetOnCall = () =>
  useTeamMutation(({ weekStart, memberId }: { weekStart: string; memberId: string }) => setOnCall(weekStart, memberId));
