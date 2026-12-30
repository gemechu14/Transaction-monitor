/** The import template's columns. The template is written from these and a filled-in file is read by the same headers. */

/** Settings' and the app's own lists that a column's dropdown shows. */
export type ListName =
  | "version"
  | "domain"
  | "company"
  | "owner"
  | "stage"
  | "environment"
  | "securityStage"
  | "businessOwner"
  | "accessClassification"
  | "dataClassification"
  | "channels"
  | "systems"
  | "hosting"
  | "operationalStatus"
  | "method"
  | "responseStatus";

export interface ImportColumn {
  header: string;
  required?: boolean;
  /** Needed only by methods that send a body. */
  requiredWithBody?: boolean;
  width: number;
  help: string;
  /** Shows a dropdown; `open` also allows typing something else. */
  list?: ListName;
  open?: boolean;
  /** One path: starts with /, no spaces or commas. */
  path?: boolean;
  date?: boolean;
}

export const API_COLUMNS = {
  name: { header: "API name", required: true, width: 24, help: "One row per integration. Not your own name" },
  version: { header: "Version", required: true, width: 10, help: "Choose or type, e.g. v1.0", list: "version", open: true },
  context: { header: "Base path", required: true, width: 22, help: "Shared start of its URLs, small letters. One path only", path: true },
  domain: { header: "Domain", required: true, width: 15, help: "Business area. Choose or type", list: "domain", open: true },
  company: { header: "Company", width: 18, help: "Outside company. Choose or type. Empty if internal", list: "company", open: true },
  owner: { header: "Owner", required: true, width: 24, help: "Developer responsible", list: "owner" },
  stage: { header: "Stage", required: true, width: 14, help: "Choose where it is now", list: "stage" },
  environment: { header: "Environment", required: true, width: 14, help: "Choose where it runs now", list: "environment" },
  securityStage: { header: "Security stage", required: true, width: 16, help: "Choose. Security work with the company", list: "securityStage" },
  description: { header: "Description", required: true, width: 42, help: "What it is for and what it does (10 to 400 characters)" },
  businessOwner: { header: "Business Owner", required: true, width: 20, help: "Department or person. Choose or type", list: "businessOwner", open: true },
  accessClassification: { header: "Access classification", required: true, width: 18, help: "Choose who may call it", list: "accessClassification" },
  dataClassification: { header: "Data classification", required: true, width: 18, help: "Choose how sensitive the data is", list: "dataClassification" },
  consumers: { header: "Channels using it", width: 20, help: "Choose one. For several, type them with commas", list: "channels", open: true },
  connectedSystems: { header: "Integration details", width: 24, help: "Systems it calls. Choose one. For several, type them with commas", list: "systems", open: true },
  hostingEnvironment: { header: "Hosting environment", width: 18, help: "Choose or type", list: "hosting", open: true },
  operationalStatus: { header: "Operational status", width: 18, help: "Choose or type", list: "operationalStatus", open: true },
  docUrl: { header: "Documentation link", width: 28, help: "Link starting with https://" },
  itsmTicket: { header: "ITSM ticket", width: 17, help: "e.g. CHG-2026-0118" },
  vpnDetails: { header: "VPN details", width: 28, help: "Tunnel type, partner's side, who set it up. No keys" },
  contractExpiry: { header: "Contract expiry", width: 15, help: "Year-month-day, e.g. 2027-06-30", date: true },
  nextReview: { header: "Next review", width: 15, help: "Year-month-day, e.g. 2027-06-30", date: true },
} as const satisfies Record<string, ImportColumn>;

export const ENDPOINT_COLUMNS = {
  api: { header: "API name", required: true, width: 24, help: "Choose it. Fill in the APIs sheet first" },
  method: { header: "Method", required: true, width: 10, help: "Choose", list: "method" },
  path: { header: "Endpoint path", required: true, width: 26, help: "The part after the base path. One per row", path: true },
  summary: { header: "What it does", required: true, width: 30, help: "One short sentence" },
  headers: { header: "Headers", required: true, width: 44, help: "One per line, Name: value. Add (optional) if not required. Write None if it has none" },
  requestBody: { header: "Request body", requiredWithBody: true, width: 40, help: "Full example. Empty when nothing is sent, e.g. GET" },
  responseStatus: { header: "Response status", required: true, width: 12, help: "Choose or type", list: "responseStatus", open: true },
  responseBody: { header: "Response body", required: true, width: 44, help: "Full example of a successful response" },
} as const satisfies Record<string, ImportColumn>;

export type ApiColumn = keyof typeof API_COLUMNS;
export type EndpointColumn = keyof typeof ENDPOINT_COLUMNS;

/** The example rows' API; rows with this name are never imported. */
export const EXAMPLE_NAME = "Example Wallet Top-up";

const json = (value: object) => JSON.stringify(value, null, 2);

export const API_EXAMPLE: Record<ApiColumn, string> = {
  name: EXAMPLE_NAME,
  version: "v1.0",
  context: "/wallet/topup",
  domain: "Payments",
  company: "Example Wallet",
  owner: "Developer full name",
  stage: "Production",
  environment: "Production",
  securityStage: "Completed",
  description: "Customers move money from their bank account to their wallet.",
  businessOwner: "Digital Banking",
  accessClassification: "External/Partner",
  dataClassification: "Confidential",
  consumers: "CoopApp",
  connectedSystems: "T24 core banking, WSO2 API Manager",
  hostingEnvironment: "On-Premises",
  operationalStatus: "Active",
  docUrl: "https://docs.example.com/topup",
  itsmTicket: "CHG-2026-0118",
  vpnDetails: "Site-to-site VPN, set up by the network team",
  contractExpiry: "2027-06-30",
  nextReview: "2027-01-15",
};

export const ENDPOINT_EXAMPLES: Record<EndpointColumn, string>[] = [
  {
    api: EXAMPLE_NAME,
    method: "POST",
    path: "/transfer",
    summary: "Moves money from an account to a wallet",
    headers: "Content-Type: application/json\nAuthorization: Bearer <token>\nX-Request-Id: 12345 (optional)",
    requestBody: json({ accountNumber: "1000000000001", walletPhone: "251900000000", amount: 500, currency: "ETB" }),
    responseStatus: "200",
    responseBody: json({ status: "SUCCESS", transactionId: "FT00000EXAMPLE", message: "Transfer completed" }),
  },
  {
    api: EXAMPLE_NAME,
    method: "GET",
    path: "/status/{transactionId}",
    summary: "Shows the status of one transfer",
    headers: "Authorization: Bearer <token>",
    requestBody: "",
    responseStatus: "200",
    responseBody: json({ transactionId: "FT00000EXAMPLE", status: "SUCCESS" }),
  },
];
