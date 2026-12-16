/** Whether a channel's consumer app is the bank's own or a partner's; null when not set yet. */
export type AppKind = "internal" | "external";

export const APP_KINDS: readonly AppKind[] = ["internal", "external"];

export const APP_KIND_LABELS: Record<AppKind, string> = {
  internal: "Internal",
  external: "External",
};

/** Matches the backend's limit for a channel's business owner. */
export const MAX_BUSINESS_OWNER = 120;
