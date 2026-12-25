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

/** Roles that can be on the integration team. */
export const TEAM_MEMBER_ROLES: readonly UserRole[] = ["USER", "ADMIN"];
