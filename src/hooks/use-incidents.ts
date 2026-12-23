import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { addIncidentNote, advanceIncident, getIncident, listIncidents, reportIncident } from "@/lib/api/incidents";
import { queryKeys } from "@/lib/query-keys";
import type { IncidentActionId, NewIncidentPayload } from "@/types/incidents";

/** Refreshes every minute so running durations and new incidents show without a reload. */
export function useIncidents(all: boolean) {
  return useQuery({
    queryKey: queryKeys.incidents(all),
    queryFn: () => listIncidents(all),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}

export function useIncident(id: string | null) {
  return useQuery({ queryKey: queryKeys.incident(id ?? ""), queryFn: () => getIncident(id ?? ""), enabled: !!id });
}

function useIncidentMutation<A, R>(fn: (args: A) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.teamAll() }),
  });
}

export const useReportIncident = () => useIncidentMutation((p: NewIncidentPayload) => reportIncident(p));
export const useAdvanceIncident = () =>
  useIncidentMutation(({ id, action, note }: { id: string; action: IncidentActionId; note?: string }) =>
    advanceIncident(id, action, note),
  );
export const useAddIncidentNote = () =>
  useIncidentMutation(({ id, text }: { id: string; text: string }) => addIncidentNote(id, text));
