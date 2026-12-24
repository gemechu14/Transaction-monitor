import type {
  Connectivity,
  DataClassification,
  DataFlow,
  IntegrationSize,
  IntegrationStyle,
  RiskTier,
} from "@/types/integration";

/** Labels for the request form's integration details, and the risk tier and size set at triage. */

export const DATA_FLOW_LABELS: Record<DataFlow, string> = {
  SEND: "We send data",
  RECEIVE: "We receive data",
  BOTH: "Both ways",
};

export const CLASSIFICATION_LABELS: Record<DataClassification, string> = {
  PUBLIC: "Public",
  INTERNAL: "Internal",
  CONFIDENTIAL: "Confidential",
  RESTRICTED: "Restricted",
};

export const CONNECTIVITY_LABELS: Record<Connectivity, string> = {
  INTERNAL_NETWORK: "Bank network only",
  VPN: "VPN",
  PRIVATE_LINK: "Private link",
  INTERNET: "Internet with IP allow-listing",
};

export const STYLE_LABELS: Record<IntegrationStyle, string> = {
  REST: "REST",
  SOAP: "SOAP",
  FILE: "File transfer",
  MESSAGING: "Messaging",
  OTHER: "Other",
};

export const RISK_TIER_LABELS: Record<RiskTier, string> = {
  TIER_1: "Tier 1 Critical",
  TIER_2: "Tier 2 Elevated",
  TIER_3: "Tier 3 Standard",
};

export const RISK_TIER_STYLES: Record<RiskTier, string> = {
  TIER_1: "bg-status-failed/10 text-status-failed",
  TIER_2: "bg-status-pending/10 text-status-pending",
  TIER_3: "bg-muted text-muted-foreground",
};

export const SIZE_LABELS: Record<IntegrationSize, string> = {
  MINOR: "Minor",
  MAJOR: "Major",
  COMPLEX: "Complex",
};

/** What each size means, and the working days it allows from the start of the build to the test sign-off. */
export const SIZES: { value: IntegrationSize; days: number; hint: string }[] = [
  { value: "MINOR", days: 5, hint: "One endpoint or a one-way flow on an existing pattern" },
  { value: "MAJOR", days: 10, hint: "Several endpoints or a two-way flow, some change on the bank side" },
  { value: "COMPLEX", days: 15, hint: "Several systems, a core change, new patterns or payment flows" },
];

export const RISK_TIERS: { value: RiskTier; hint: string }[] = [
  { value: "TIER_1", hint: "Payments, customer data or a core system" },
  { value: "TIER_2", hint: "Confidential data or an outside company" },
  { value: "TIER_3", hint: "Internal, low-risk data" },
];

/** A date `days` working days (Monday to Friday) after `from`, as YYYY-MM-DD. */
export function addWorkingDays(from: string, days: number): string {
  const date = new Date(`${from}T00:00:00Z`);
  let left = days;
  while (left > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    const weekday = date.getUTCDay();
    if (weekday !== 0 && weekday !== 6) left--;
  }
  return date.toISOString().slice(0, 10);
}
