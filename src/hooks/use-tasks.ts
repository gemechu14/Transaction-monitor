import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  addTaskComment,
  assignTask,
  createBucket,
  createTask,
  deleteBucket,
  deleteTask,
  getTask,
  listTasks,
  renameBucket,
  suggestAssignees,
  updateTask,
} from "@/lib/api/tasks";
import { queryKeys } from "@/lib/query-keys";
import type { NewTaskPayload, SuggestionParams, TaskListParams, TaskUpdatePayload } from "@/types/tasks";

/** The board; keeps the last one on screen while a new filter loads. */
export function useTasks(params: TaskListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.tasks(params),
    queryFn: () => listTasks(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

export function useTask(id: string | null) {
  return useQuery({ queryKey: queryKeys.task(id ?? ""), queryFn: () => getTask(id ?? ""), enabled: !!id });
}

/** Suggestions refresh as the form changes, but only once there is something to match on. */
export function useAssignSuggestions(params: SuggestionParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.suggestions(params),
    queryFn: () => suggestAssignees(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

/** Task changes touch the board, the task, members' workload and suggestions, so all of the team is refreshed. */
function useTaskMutation<A, R>(fn: (args: A) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.teamAll() }),
  });
}

export const useCreateTask = () => useTaskMutation((p: NewTaskPayload) => createTask(p));
export const useUpdateTask = () =>
  useTaskMutation(({ id, payload }: { id: string; payload: TaskUpdatePayload }) => updateTask(id, payload));
export const useDeleteTask = () => useTaskMutation((id: string) => deleteTask(id));
export const useAssignTask = () =>
  useTaskMutation(({ id, memberIds, reason }: { id: string; memberIds: string[]; reason?: string }) =>
    assignTask(id, memberIds, reason),
  );
export const useAddTaskComment = () =>
  useTaskMutation(({ id, text }: { id: string; text: string }) => addTaskComment(id, text));
export const useCreateBucket = () => useTaskMutation((name: string) => createBucket(name));
export const useRenameBucket = () =>
  useTaskMutation(({ id, name }: { id: string; name: string }) => renameBucket(id, name));
export const useDeleteBucket = () => useTaskMutation((id: string) => deleteBucket(id));
