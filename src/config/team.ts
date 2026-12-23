import type { ExperienceLevel } from "@/types/team";

export const EXPERIENCE_LEVELS: readonly ExperienceLevel[] = ["NEW", "INTERMEDIATE", "EXPERIENCED"];

export const EXPERIENCE_LABELS: Record<ExperienceLevel, string> = {
  NEW: "New to WSO2",
  INTERMEDIATE: "Some WSO2 experience",
  EXPERIENCED: "Experienced with WSO2",
};

/** Short form for tight table cells. */
export const EXPERIENCE_SHORT: Record<ExperienceLevel, string> = {
  NEW: "New",
  INTERMEDIATE: "Intermediate",
  EXPERIENCED: "Experienced",
};

export const EXPERIENCE_HINTS: Record<ExperienceLevel, string> = {
  NEW: "Learning WSO2. Give guided work or pair with someone experienced.",
  INTERMEDIATE: "Has delivered WSO2 work with some help.",
  EXPERIENCED: "Delivers WSO2 integrations alone and can guide others.",
};

export const EXPERIENCE_STYLES: Record<ExperienceLevel, string> = {
  NEW: "bg-status-pending/12 text-amber-700 dark:text-status-pending",
  INTERMEDIATE: "bg-primary-soft text-primary-strong",
  EXPERIENCED: "bg-status-success/12 text-emerald-700 dark:text-status-success",
};

/** Same bands as the backend: free under 50%, busy from 85%, overbooked over 100%. */
export type LoadBand = "free" | "available" | "busy" | "overbooked";

export function loadBand(load: number | null): LoadBand {
  if (load === null || load > 1) return "overbooked";
  if (load >= 0.85) return "busy";
  if (load < 0.5) return "free";
  return "available";
}

export const LOAD_BAR: Record<LoadBand, string> = {
  free: "bg-primary",
  available: "bg-primary",
  busy: "bg-status-pending",
  overbooked: "bg-status-failed",
};

export const LOAD_LABELS: Record<LoadBand, string> = {
  free: "Free",
  available: "Has room",
  busy: "Busy",
  overbooked: "Overbooked",
};

/** Two-letter initials for an avatar. */
export function initials(name: string): string {
  const parts = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}

/** A steady colour per person, from their id. */
export function personHue(id: string): number {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}
