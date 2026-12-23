import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { addMilestone, deleteMilestone, getImpact } from "@/lib/api/impact";
import { queryKeys } from "@/lib/query-keys";
import type { ImpactParams, NewMilestonePayload } from "@/types/impact";

export function useImpact(params: ImpactParams) {
  return useQuery({
    queryKey: queryKeys.impact(params),
    queryFn: () => getImpact(params),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

function useMilestoneMutation<A, R>(fn: (args: A) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["team", "impact"] }),
  });
}

export const useAddMilestone = () => useMilestoneMutation((p: NewMilestonePayload) => addMilestone(p));
export const useDeleteMilestone = () => useMilestoneMutation((id: string) => deleteMilestone(id));
