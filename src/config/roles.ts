import type { UserRole } from "@/types/auth";

/**
 * What people see for each stored role. The stored values stay the same; ADMIN is the
 * integration manager and USER a team member. Matches the backend's lib/roles.ts.
 */
export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Manager",
  USER: "Member",
  DIRECTOR: "Director",
  RECONCILIATION: "Reconciliation",
  PRESIDENT: "President",
};

/** One line on what each role is for, shown where a role is chosen. */
export const ROLE_HINTS: Record<UserRole, string> = {
  ADMIN: "Runs the integration team, users and settings",
  USER: "Integration developer on the team",
  DIRECTOR: "Follows the team and submits requests",
  RECONCILIATION: "Reconciliation team; sees reconciliation only",
  PRESIDENT: "Leadership; views the monitoring dashboard only",
};

/** The integration team first, then the people around it. */
export const ROLE_ORDER: readonly UserRole[] = ["ADMIN", "USER", "DIRECTOR", "PRESIDENT", "RECONCILIATION"];

/** Roles a director can add, change and disable in Settings. Managers handle every role. */
export const DIRECTOR_MANAGED_ROLES: readonly UserRole[] = ["DIRECTOR", "PRESIDENT", "RECONCILIATION"];

/** The roles someone can give and manage in Settings: every role for a manager, a few for a director. */
export function manageableRoles(role: UserRole | undefined): readonly UserRole[] {
  if (role === "ADMIN") return ROLE_ORDER;
  return role === "DIRECTOR" ? DIRECTOR_MANAGED_ROLES : [];
}

/** Roles that can be on the integration team. */
export const TEAM_MEMBER_ROLES: readonly UserRole[] = ["USER", "ADMIN"];
