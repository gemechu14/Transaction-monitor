import type { Note } from "@/components/shared/note-thread";
import type { TaskPriority, TaskStatus } from "@/types/tasks";

export type DirectiveState = "SENT" | "IN_PROGRESS" | "REPORTED" | "DONE" | "CANCELLED";
export type DirectiveActionId = "accept" | "report" | "confirm" | "reopen" | "cancel";

export interface DirectiveTask {
  id: string;
  title: string;
  status: TaskStatus;
  people: string[];
  dueDate: string | null;
  overdue: boolean;
}

export interface Directive {
  /** "DIR-4" */
  id: string;
  number: number;
  title: string;
  detail: string;
  priority: TaskPriority;
  dueDate: string;
  state: DirectiveState;
  stateLabel: string;
  issuedBy: { id: string; name: string; role: string };
  taskCount: number;
  doneCount: number;
  tasks: DirectiveTask[];
  overdue: boolean;
  closedAt: string | null;
  createdAt: string;
}

export interface DirectivesResponse {
  rows: Directive[];
  counts: Record<DirectiveState, number>;
  canIssue: boolean;
}

export interface DirectiveAction {
  id: DirectiveActionId;
  label: string;
  to: DirectiveState;
  /** Shortest note the action takes; 0 means optional. */
  minNote: number;
  notePrompt: string;
}

export interface DirectiveHistoryLine {
  id: string;
  by: string;
  action: string;
  note: string | null;
  at: string;
}

export interface DirectiveDetailResponse {
  directive: Directive & { comments: Note[]; history: DirectiveHistoryLine[] };
  actions: DirectiveAction[];
  canAddTasks: boolean;
  canComment: boolean;
}

export interface NewDirectivePayload {
  title: string;
  detail: string;
  priority: TaskPriority;
  dueDate: string;
}
