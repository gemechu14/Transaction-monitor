import type { ExperienceLevel } from "@/types/team";

/** best: top pick; good: a fine choice; caution: possible, read the warnings; avoid: away or overbooked. */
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

/** Who should own a request, for the hours and date being typed into the assign form. */
export interface OwnerSuggestionParams {
  requestId: string;
  estimateHours?: number;
  targetDate?: string;
}
