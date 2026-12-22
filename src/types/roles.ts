import type { UserRole } from "@/types/auth";

export type Access = "full" | "own" | "view" | "none";

export interface RoleSummary {
  id: UserRole;
  label: string;
  description: string;
  /** Active people with this role. */
  people: number;
}

export interface Capability {
  area: string;
  label: string;
  access: Record<UserRole, Access>;
}

export interface RolesResponse {
  roles: RoleSummary[];
  capabilities: Capability[];
  accessLabels: Record<Access, string>;
}
