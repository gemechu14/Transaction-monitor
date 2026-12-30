import type { HubSettings } from "@/types/settings";

export type RegistryChoices = HubSettings["registry"];

/** The security register's fields on an API, the Settings list each one picks from, and how it reads. */
export const SECURITY_FIELDS = [
  { key: "businessOwner", list: "businessOwners", label: "Business Owner", hint: "Department, business unit or person" },
  { key: "hostingEnvironment", list: "hostingEnvironments", label: "Hosting environment" },
  { key: "accessClassification", list: "accessClassifications", label: "Access classification" },
  { key: "dataClassification", list: "dataClassifications", label: "Data classification" },
  { key: "connectedSystems", list: "connectedSystems", label: "Connected systems", hint: "Systems, applications and outside providers" },
  { key: "operationalStatus", list: "operationalStatuses", label: "Operational status" },
] as const;

export type SecurityField = (typeof SECURITY_FIELDS)[number]["key"];

/** The server's starting lists, for a backend that doesn't send them yet. The manager edits them in Settings. */
export const DEFAULT_REGISTRY: RegistryChoices = {
  businessOwners: [
    "Digital Banking",
    "Retail Banking",
    "Corporate Banking",
    "Interest-Free Banking",
    "Treasury",
    "Trade Services",
    "Card Banking",
    "Information Technology",
  ],
  hostingEnvironments: ["On-Premises", "Private Cloud", "Public Cloud", "Hybrid", "Third-Party Hosted"],
  accessClassifications: ["Internal", "External/Partner", "Public"],
  dataClassifications: ["Public", "Internal", "Confidential", "Restricted"],
  connectedSystems: ["T24 core banking", "WSO2 API Manager", "WSO2 Micro Integrator", "IPS", "SMS gateway", "Coop app"],
  operationalStatuses: ["Active", "Inactive", "Suspended", "Under Maintenance"],
};
