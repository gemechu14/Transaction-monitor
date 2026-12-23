import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { addDirectiveComment, advanceDirective, getDirective, issueDirective, listDirectives } from "@/lib/api/directives";
import { queryKeys } from "@/lib/query-keys";
import type { DirectiveActionId, NewDirectivePayload } from "@/types/directives";

export function useDirectives() {
  return useQuery({ queryKey: queryKeys.directives(), queryFn: listDirectives, staleTime: 15_000 });
}

export function useDirective(id: string | null) {
  return useQuery({ queryKey: queryKeys.directive(id ?? ""), queryFn: () => getDirective(id ?? ""), enabled: !!id });
}

/** Directive changes show on the task board's link lists too, so the whole team prefix is refreshed. */
function useDirectiveMutation<A, R>(fn: (args: A) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.teamAll() }),
  });
}

export const useIssueDirective = () => useDirectiveMutation((p: NewDirectivePayload) => issueDirective(p));
export const useAdvanceDirective = () =>
  useDirectiveMutation(({ id, action, note }: { id: string; action: DirectiveActionId; note?: string }) =>
    advanceDirective(id, action, note),
  );
export const useAddDirectiveComment = () =>
  useDirectiveMutation(({ id, text }: { id: string; text: string }) => addDirectiveComment(id, text));
