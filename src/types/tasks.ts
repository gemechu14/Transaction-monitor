import type { ExperienceLevel, Leave, Workload } from "@/types/team";

export type TaskStatus = "BACKLOG" | "TODO" | "IN_PROGRESS" | "REVIEW" | "BLOCKED" | "DONE";
export type TaskPriority = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export interface ChecklistItem {
  id?: string;
  text: string;
  done: boolean;
}

interface Link {
  id: string;
  title: string;
}

export interface Task {
  /** "TSK-12" */
  id: string;
  number: number;
  title: string;
  description: string;
  status: TaskStatus;
  statusLabel: string;
  priority: TaskPriority;
  bucket: { id: string; name: string } | null;
  startDate: string | null;
  dueDate: string | null;
  estimateHours: number;
  people: { id: string; name: string }[];
  request: Link | null;
  api: { id: string; name: string; domain: string } | null;
  directive: Link | null;
  incident: Link | null;
  blockReason: string | null;
  checklist: ChecklistItem[];
  checklistDone: number;
  comments: number;
  position: number;
  overdue: boolean;
  dueSoon: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BoardMember extends Partial<Workload> {
  id: string;
  name: string;
  jobTitle: string;
  experience: ExperienceLevel;
  experienceLabel: string;
  away: Leave | null;
}

export interface TaskListResponse {
  rows: Task[];
  buckets: { id: string; name: string }[];
  members: BoardMember[];
  requests: { id: string; code: string; title: string }[];
  apis: { id: string; name: string }[];
  directives: { id: string; code: string; title: string }[];
  incidents: { id: string; code: string; title: string }[];
  /** Admins plan the board: titles, buckets, dates, people. */
  canPlan: boolean;
  /** Team members can work their tasks; directors only look. */
  canEdit: boolean;
}

export interface TaskListParams {
  q?: string;
  priority?: TaskPriority | "";
  assignee?: string;
  flag?: "overdue" | "blocked" | "";
}

export interface TaskNote {
  id: string;
  by: string;
  text: string;
  at: string;
}

export interface TaskActivity {
  id: string;
  by: string;
  action: string;
  note: string | null;
  at: string;
}

export interface TaskDetailResponse {
  task: Task & { createdBy: string | null; comments: TaskNote[]; activity: TaskActivity[] };
  canEdit: boolean;
  canPlan: boolean;
  canTake: boolean;
}

export interface NewTaskPayload {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  bucketId?: string | null;
  startDate?: string | null;
  dueDate?: string | null;
  estimateHours?: number;
  requestId?: string | null;
  apiId?: string | null;
  directiveId?: string | null;
  incidentId?: string | null;
  memberIds?: string[];
  checklist?: ChecklistItem[];
}

export type TaskUpdatePayload = Partial<
  Omit<NewTaskPayload, "memberIds"> & { blockReason: string | null; position: number }
>;

export type Fit = "best" | "good" | "caution" | "avoid";

export interface Suggestion {
  memberId: string;
  name: string;
  score: number;
  fit: Fit;
  band: "free" | "available" | "busy" | "overbooked";
  freeHours: number;
  experience: ExperienceLevel;
  reasons: { tone: "good" | "warn" | "info"; text: string }[];
}

export interface SuggestionParams {
  taskId?: string;
  title?: string;
  priority?: TaskPriority;
  estimateHours?: number;
  dueDate?: string;
  apiId?: string;
  requestId?: string;
}
