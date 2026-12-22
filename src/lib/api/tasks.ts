import { authFetch } from "@/lib/api/auth-client";
import type {
  NewTaskPayload,
  Suggestion,
  SuggestionParams,
  Task,
  TaskDetailResponse,
  TaskListParams,
  TaskListResponse,
  TaskUpdatePayload,
} from "@/types/tasks";

const json = (method: string, body?: unknown) => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });
const task = (id: string) => `/api/tasks/${encodeURIComponent(id)}`;

function query(params: object): string {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") search.set(k, String(v));
  const text = search.toString();
  return text ? `?${text}` : "";
}

/** The whole board with members' workload and what tasks can link to. */
export function listTasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  return authFetch(`/api/tasks${query(params)}`);
}

export function createTask(payload: NewTaskPayload): Promise<{ id: string }> {
  return authFetch("/api/tasks", json("POST", payload));
}

export function getTask(id: string): Promise<TaskDetailResponse> {
  return authFetch(task(id));
}

export function updateTask(id: string, payload: TaskUpdatePayload): Promise<{ task: Task }> {
  return authFetch(task(id), json("PATCH", payload));
}

export function deleteTask(id: string): Promise<{ ok: true }> {
  return authFetch(task(id), json("DELETE"));
}

/** Sets the people on a task; taking someone off needs a reason. */
export function assignTask(id: string, memberIds: string[], reason = ""): Promise<{ task: Task }> {
  return authFetch(`${task(id)}/assign`, json("POST", { memberIds, reason }));
}

export function addTaskComment(id: string, text: string): Promise<{ id: string }> {
  return authFetch(`${task(id)}/comments`, json("POST", { text }));
}

/** The team ranked for a task, with the reasons for each place. */
export function suggestAssignees(params: SuggestionParams): Promise<{ suggestions: Suggestion[] }> {
  return authFetch(`/api/tasks/suggestions${query(params)}`);
}

export function createBucket(name: string): Promise<{ bucket: { id: string; name: string } }> {
  return authFetch("/api/tasks/buckets", json("POST", { name }));
}

export function renameBucket(id: string, name: string): Promise<{ ok: true }> {
  return authFetch(`/api/tasks/buckets/${encodeURIComponent(id)}`, json("PATCH", { name }));
}

export function deleteBucket(id: string): Promise<{ ok: true }> {
  return authFetch(`/api/tasks/buckets/${encodeURIComponent(id)}`, json("DELETE"));
}
