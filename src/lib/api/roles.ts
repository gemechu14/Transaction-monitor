import { authFetch } from "@/lib/api/auth-client";
import type { RolesResponse } from "@/types/roles";

/** Managers only: the roles, people per role and what each may do. */
export function getRoles(): Promise<RolesResponse> {
  return authFetch("/api/roles");
}
