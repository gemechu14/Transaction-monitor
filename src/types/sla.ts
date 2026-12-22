/** A service-level clock from the SLAs in Settings, as the server works it out. */
export interface SlaClock {
  /** What it measures: "Triage", "Decision" or "Acknowledge". */
  label: string;
  limitMinutes: number;
  startedAt: string;
  dueAt: string;
  /** Negative once it is late. */
  minutesLeft: number;
  breached: boolean;
}
