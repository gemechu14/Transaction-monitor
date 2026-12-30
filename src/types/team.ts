import type { UserRole } from "@/types/auth";
import type { CatalogApi, RequestStage, RequestType, RequesterKind } from "@/types/integration";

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
  /** When they were added to the team, and by whom (null for members added before that was kept). */
  createdAt?: string;
  createdBy?: { id: string; email: string; name: string } | null;
  leave: Leave[];
  away: Leave | null;
  workload: Workload | null;
}

export interface MembersResponse {
  rows: TeamMember[];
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

/** A project (request) a member owns, as their detail page lists it. */
export interface MemberProject {
  /** "REQ-101" */
  id: string;
  title: string;
  type: RequestType;
  stage: RequestStage;
  requesterKind: RequesterKind;
  requesterOrg: string | null;
  estimateHours: number | null;
  targetDate: string | null;
  /** When it was assigned to this member. */
  assignedAt: string | null;
  updatedAt: string;
  apis: { id: string; name: string; version: string }[];
}

export interface MemberDetailResponse {
  member: TeamMember;
  projects: MemberProject[];
  apis: CatalogApi[];
}
