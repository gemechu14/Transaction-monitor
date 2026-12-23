import type { UserRole } from "@/types/auth";

/** How much WSO2 work someone has done. Drives the assignment suggestions. */
export type ExperienceLevel = "NEW" | "INTERMEDIATE" | "EXPERIENCED";

export interface Leave {
  from: string;
  to: string;
  /** e.g. "Annual leave", "Training" */
  type: string;
}

/** Two weeks of planned work against the hours someone can give. */
export interface Workload {
  openTasks: number;
  planned: number;
  capacity: number;
  /** planned / capacity; null when there is work but no capacity at all (fully away). */
  load: number | null;
  overdue: number;
  blocked: number;
}

export interface TeamMember {
  id: string;
  name: string;
  /** Their Coop email, which is also the Microsoft account they sign in with. */
  email: string;
  role: UserRole;
  signInDisabled: boolean;
  lastLoginAt: string | null;
  jobTitle: string;
  experience: ExperienceLevel;
  experienceLabel: string;
  skills: string[];
  /** Business areas they have delivered before, e.g. "Payments". */
  domains: string[];
  weeklyHours: number;
  active: boolean;
  joinedAt: string;
  deactivatedAt: string | null;
  leave: Leave[];
  away: Leave | null;
  onCallNow: boolean;
  workload: Workload | null;
}

export interface OnCallWeek {
  weekStart: string;
  weekEnd: string;
  memberId: string;
  name: string;
  current: boolean;
}

export interface MembersResponse {
  rows: TeamMember[];
  onCall: OnCallWeek[];
  /** People who can already sign in but aren't on the team. Admin only. */
  notOnTeam: { id: string; email: string; name: string; role: TeamRole }[];
  experienceLevels: { value: ExperienceLevel; label: string }[];
}

export interface MemberPayload {
  name: string;
  jobTitle: string;
  experience: ExperienceLevel;
  skills: string[];
  domains: string[];
  weeklyHours: number;
  /** Member or manager; directors and reconciliation aren't on the team. */
  role: TeamRole;
}

export type TeamRole = Extract<UserRole, "USER" | "ADMIN">;

export interface NewMemberPayload extends MemberPayload {
  email: string;
}

export type MemberUpdatePayload = Partial<MemberPayload> & { leave?: Leave[] };
