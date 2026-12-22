import type { Note } from "@/components/shared/note-thread";
import type { TaskPriority } from "@/types/priority";

export type DirectiveState = "SENT" | "IN_PROGRESS" | "REPORTED" | "DONE" | "CANCELLED";
export type DirectiveActionId = "accept" | "report" | "confirm" | "reopen" | "cancel";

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
  canComment: boolean;
}

export interface NewDirectivePayload {
  title: string;
  detail: string;
  priority: TaskPriority;
  dueDate: string;
}
