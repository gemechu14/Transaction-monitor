/** Types for the integration pages, from the TM backend's /api/apis and /api/requests. */

import type { SlaClock } from "@/types/sla";

export type ApiStage = "Requested" | "Design" | "Development" | "Testing" | "UAT" | "Production" | "Deprecated" | "Retired";
export type ApiEnvironment = "Test" | "UAT" | "Production";
/** Where the security work with the API's company stands; NOT_NEEDED for internal APIs. */
export type ApiSecurityStage = "NOT_NEEDED" | "NOT_STARTED" | "MEETING" | "VPN_FORM_SENT" | "COMPLETED";

/** A person on the integration team: anyone who can own an API or a request. */
export interface TeamMember {
  id: string;
  email: string;
  /** Display name, or the email when there is none. */
  name: string;
}

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiHeader {
  name: string;
  /** An example or fixed value, e.g. "application/json" or "{{token}}". */
  value: string;
  required: boolean;
  description: string;
}

/** One way to call an API, with examples a caller can copy. */
export interface ApiEndpoint {
  method: HttpMethod;
  /** Under the API's context, e.g. "/balance/{accountNumber}". */
  path: string;
  summary: string;
  headers: ApiHeader[];
  /** Example request body, usually JSON; "" when there is none. */
  requestBody: string;
  responseStatus: number;
  responseBody: string;
}

/** A request about an API: the one that built it, and later changes, access and support. */
export interface ApiRequestRef {
  /** "REQ-101" */
  id: string;
  title: string;
  type: RequestType;
  stage: RequestStage;
  requesterOrg?: string | null;
  createdAt?: string;
  /** Who it is assigned to, and when; null until it has an owner. */
  owner?: string | null;
  assignedAt?: string | null;
}

export interface CatalogApi {
  id: string;
  name: string;
  /** e.g. "v1.0" */
  version: string;
  /** The gateway path, e.g. "/transfers/internal". */
  context: string;
  domain: string;
  /** The outside company it is for; null for internal APIs. */
  company: string | null;
  securityStage: ApiSecurityStage;
  stage: ApiStage;
  environment: ApiEnvironment;
  description: string;
  ownerId: string | null;
  owner: TeamMember | null;
  /** When it was given its owner; null without one. */
  assignedAt: string | null;
  /** WSO2 source ids of the consumer apps that call it. */
  consumers: string[];
  docUrl: string | null;
  /** The ITSM change or ticket that put it live, e.g. "CHG-2026-0118". */
  itsmTicket: string | null;
  /** How the partner connects: tunnel type, their side, who set it up. */
  vpnDetails: string | null;
  /** When the agreement with the partner ends, as an ISO time at midnight UTC. */
  contractExpiry: string | null;
  /** When it is next due for its yearly review, as an ISO time at midnight UTC. */
  nextReview: string | null;
  /** The security register (choices from Settings › API registry); empty on APIs added before it. */
  businessOwner: string | null;
  hostingEnvironment: string | null;
  accessClassification: string | null;
  dataClassification: string | null;
  connectedSystems: string[];
  operationalStatus: string | null;
  endpoints: ApiEndpoint[];
  /** Left out where only the API itself was saved. */
  requests?: ApiRequestRef[];
  createdAt: string;
  /** Who added it; null when that wasn't kept (APIs added before it was). */
  createdBy: TeamMember | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface ApiDetailResponse {
  api: CatalogApi;
  /** The manager, or the member who owns the API. */
  canEditDocs: boolean;
  /** True for members: their edits and deletes wait for the manager. */
  changesNeedApproval: boolean;
  /** A member's edit or delete waiting for the manager, if any. */
  pendingChange: { id: string; kind: ApiChangeKind; askedAt: string; askedBy: string } | null;
  /** Every change with its reason, newest first. */
  history: ApiHistoryEntry[];
}

export type ApiChangeKind = "DETAILS" | "DOCS" | "DELETE";
/** APPLIED: saved at once with no review (the manager's own change, or a member's during development). */
export type ApiChangeStatus = "PENDING" | "APPROVED" | "REJECTED" | "APPLIED";

/** A save that applied, or one that now waits for the manager's approval. */
export type ApiSaveResult = { api: CatalogApi; pending?: undefined } | { pending: true; changeId: string };
export type ApiDocsSaveResult = { ok: true; pending?: undefined } | { pending: true; changeId: string };

/** A change to an API, as the Approvals table lists it. */
export interface ApiChangeRow {
  id: string;
  kind: ApiChangeKind;
  label: string;
  /** Null once the API is deleted. */
  apiId: string | null;
  apiName: string;
  /** The detail fields a DETAILS change touches. */
  fields: string[];
  /** Why it was changed, written by whoever changed it. */
  reason: string | null;
  status: ApiChangeStatus;
  askedBy: string;
  askedAt: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  comments: number;
}

export interface ApprovalsResponse {
  canReview: boolean;
  /** Reviewed and applied changes stay listed this many days. */
  recentDays: number;
  rows: ApiChangeRow[];
}

export interface ApiChangeComment {
  id: string;
  text: string;
  at: string;
  by: TeamMember;
}

/** One change with the API before and after, its reason, the decision and the conversation. */
export interface ApiChange {
  id: string;
  kind: ApiChangeKind;
  label: string;
  apiId: string | null;
  apiName: string;
  before: Record<string, unknown>;
  after: Record<string, unknown> | null;
  fields: string[];
  reason: string | null;
  status: ApiChangeStatus;
  askedBy: TeamMember;
  askedAt: string;
  reviewedBy: TeamMember | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  comments: ApiChangeComment[];
}

export interface ApprovalDetailResponse {
  change: ApiChange;
  /** Owner ids in the change, by name. */
  people: Record<string, string>;
  /** The manager, while it waits. */
  canReview: boolean;
}

/** One line of an API's change history. */
export interface ApiHistoryEntry {
  id: string;
  kind: ApiChangeKind;
  label: string;
  status: ApiChangeStatus;
  reason: string | null;
  at: string;
  by: string;
}

export interface ApiDocsPayload {
  description: string;
  endpoints: ApiEndpoint[];
}

/** A catalog API a request (a project) covers, with a short list of its endpoints. */
export interface LinkedApi {
  id: string;
  name: string;
  version: string;
  context: string;
  /** The outside company it is for; null for internal APIs. */
  company: string | null;
  stage: ApiStage;
  securityStage: ApiSecurityStage;
  endpoints: Pick<ApiEndpoint, "method" | "path" | "summary">[];
}

export interface ApiCatalogResponse {
  apis: CatalogApi[];
  members: TeamMember[];
}

/** Fields sent to add an API, or the changed ones to edit it. */
export interface ApiPayload {
  name: string;
  version: string;
  context: string;
  domain: string;
  /** The outside company it is for; null for internal APIs. */
  company: string | null;
  securityStage: ApiSecurityStage;
  stage: ApiStage;
  environment: ApiEnvironment;
  description: string;
  ownerId: string | null;
  consumers: string[];
  docUrl: string | null;
  itsmTicket: string | null;
  vpnDetails: string | null;
  /** "2027-06-30", or null to clear it. */
  contractExpiry: string | null;
  nextReview: string | null;
  businessOwner: string | null;
  hostingEnvironment: string | null;
  accessClassification: string | null;
  dataClassification: string | null;
  connectedSystems: string[];
  operationalStatus: string | null;
}

/** One API of a bulk import, with its endpoints. */
export type ApiImportPayload = ApiPayload & { endpoints: ApiEndpoint[] };

/** Skipped APIs were already in the catalog and are unchanged. */
export interface ApiImportResult {
  added: number;
  skipped: number;
}

export type RequestType = "NEW_API" | "CHANGE_API" | "ACCESS" | "SUPPORT";

export type RequestStage =
  | "TRIAGE"
  | "DESIGN"
  | "BUILD"
  | "TEST"
  | "UAT"
  | "RELEASE"
  | "REVIEW"
  | "IN_WORK"
  | "CONFIRM"
  | "INFO_NEEDED"
  | "CLOSED"
  | "REJECTED";

export type DataFlow = "SEND" | "RECEIVE" | "BOTH";
export type DataClassification = "PUBLIC" | "INTERNAL" | "CONFIDENTIAL" | "RESTRICTED";
export type Connectivity = "INTERNAL_NETWORK" | "VPN" | "PRIVATE_LINK" | "INTERNET";
export type IntegrationStyle = "REST" | "SOAP" | "FILE" | "MESSAGING" | "OTHER";
/** Tier 1 Critical, Tier 2 Elevated, Tier 3 Standard. */
export type RiskTier = "TIER_1" | "TIER_2" | "TIER_3";
export type IntegrationSize = "MINOR" | "MAJOR" | "COMPLEX";

/** The request form's integration details (API requests). */
export interface RequestIntake {
  /** Owns the integration after go-live. */
  businessOwner: string;
  dataFlow: DataFlow;
  classification: DataClassification;
  personalData: boolean;
  /** Account, balance or transaction data. */
  financialData: boolean;
  connectivity: Connectivity;
  style: IntegrationStyle;
  /** The company's country; needed when a company asks. */
  country: string | null;
  /** Where the company's servers are. */
  serverLocation: string | null;
}

/** The four 1–5 ratings behind a request's priority score. */
export interface ScoreInput {
  businessValue: number;
  regulatory: number;
  users: number;
  deadline: number;
}

/** A request as the list returns it. */
export interface IntegrationRequest {
  /** "REQ-101" */
  id: string;
  number: number;
  type: RequestType;
  title: string;
  /** WSO2 source id of the consumer app it concerns, if any. */
  source: string | null;
  /** The catalog APIs it covers; a new-API request gets its first one when it is assigned. */
  apis: LinkedApi[];
  stage: RequestStage;
  /** Who or what it is waiting on, e.g. "Build"; null once finished. */
  step: string | null;
  requester: TeamMember;
  /** A team inside the bank, or an outside company. */
  requesterKind: RequesterKind;
  /** The asking team or company; null on requests from before it was asked. */
  requesterOrg: string | null;
  owner: TeamMember | null;
  /** When it was given its owner; null until assigned. */
  assignedAt: string | null;
  /** The owner's estimate in hours, set when it was assigned. */
  estimateHours: number | null;
  /** Weighted 1–5; null until scored. */
  score: number | null;
  /** Set when an API request is assigned. */
  riskTier: RiskTier | null;
  size: IntegrationSize | null;
  /** Working days the size allows from the start of the build to the test sign-off. */
  buildDays: number | null;
  /** The integration details; null until someone fills them in. */
  intake: RequestIntake | null;
  /** Place in the queue of open requests; null once finished. */
  queuePosition: number | null;
  /** "YYYY-MM-DD"; null when the requester gave no date. */
  neededBy: string | null;
  targetDate: string | null;
  overdue: boolean;
  /** When it reached its current stage. */
  stageEnteredAt: string;
  /** The triage or decision clock; null at stages no SLA covers. */
  sla: SlaClock | null;
  createdAt: string;
  updatedAt: string;
}

export type RequestGroup = "waiting" | "delivery" | "done" | "rejected";

export interface RequestListResponse {
  rows: IntegrationRequest[];
  /** Per progress group, plus how many are past their SLA. */
  counts: Record<RequestGroup, number> & { slaBreached?: number };
  members: TeamMember[];
  /** Weights in percent. */
  weights: ScoreInput;
  queueLength: number;
}

export interface RequestListParams {
  stage?: RequestStage[];
  type?: RequestType[];
  mine?: boolean;
}

export interface NewRequestPayload {
  type: RequestType;
  title: string;
  reason: string;
  source: string | null;
  /** "YYYY-MM-DD"; null when the requester gave no date. */
  neededBy: string | null;
  expectedVolume: number | null;
  expectedValue: number | null;
  requesterKind: RequesterKind;
  requesterOrg: string;
  /** The catalog API it is about; required for a change, empty for a new API. */
  apiId: string | null;
}

/** An edit to what was asked. The type and the APIs stay as they are. */
export type RequestEditPayload = Omit<NewRequestPayload, "type" | "apiId">;

export type RequesterKind = "INTERNAL" | "EXTERNAL";

/** A request on the project board: its column and where it may move. */
export type BoardColumn = "design" | "doing" | "testing" | "acceptance" | "release" | "done";

export interface BoardRequest extends IntegrationRequest {
  column: BoardColumn;
  /** The columns in this request's flow. */
  columns: BoardColumn[];
  /** The owner and managers move cards. */
  canMove: boolean;
}

export interface BoardResponse {
  columns: { id: BoardColumn; label: string }[];
  rows: BoardRequest[];
  /** Done work stays this many days. */
  doneDays: number;
}

export interface RequestComment {
  id: string;
  at: string;
  text: string;
  by: TeamMember;
}

export interface RequestEvent {
  id: string;
  at: string;
  /** What was done, e.g. "Approve and assign". */
  action: string;
  note: string | null;
  by: TeamMember;
}

/** One request with everything the detail panel shows. */
export interface IntegrationRequestDetail extends IntegrationRequest {
  reason: string;
  expectedVolume: number | null;
  expectedValue: number | null;
  scoreInput: ScoreInput | null;
  /** Where a request waiting on its requester goes back to. */
  returnStage: RequestStage | null;
  queueLength: number;
  comments: RequestComment[];
  history: RequestEvent[];
}

/** An action the signed-in user can take now, and what it needs besides the click. */
export interface RequestAction {
  id: string;
  label: string;
  needs: ("note" | "score" | "owner" | "sizing")[];
}

/** A gate check and, once ticked, who ticked it and when. */
export interface GateCheck {
  key: string;
  label: string;
  hint: string;
  done: { by: TeamMember; at: string; note: string | null } | null;
}

/** One of the SOP's gates: the checks to tick before the request moves into `opens`. */
export interface RequestGate {
  opens: RequestStage;
  label: string;
  checks: GateCheck[];
}

export type FileKind = "PROPOSAL" | "REQUIREMENTS" | "SYSTEM_FLOW" | "API_DOCS" | "OTHER";

/** A document attached to a request. */
export interface RequestFile {
  id: string;
  kind: FileKind;
  name: string;
  /** Bytes. */
  size: number;
  at: string;
  by: TeamMember;
  /** Whoever added it, or the manager. */
  canRemove: boolean;
}

export interface RequestDetailResponse {
  request: IntegrationRequestDetail;
  actions: RequestAction[];
  /** The stages shown as progress, in order. */
  flow: RequestStage[];
  /** The manager or the owner, while the request is open. */
  canEditApis: boolean;
  /** The manager, the owner or whoever logged it, while an API request is open. */
  canEditIntake: boolean;
  /** The manager, before development starts: may change what was asked. */
  canEdit: boolean;
  /** API requests only; empty for other work. */
  gates: RequestGate[];
  /** The owner or the manager, while the request is open. */
  canTickChecks: boolean;
  files: RequestFile[];
  /** The manager, the owner or whoever logged it; directors only read. */
  canAttach: boolean;
  members: TeamMember[];
  weights: ScoreInput;
  /** A starting deadline rating from how soon the request is needed. */
  suggestedDeadlineRating: number;
}

export interface AdvanceRequestPayload {
  action: string;
  note?: string;
  score?: ScoreInput;
  ownerId?: string;
  /** "YYYY-MM-DD" */
  targetDate?: string;
  /** Whole hours; needed with an owner. */
  estimateHours?: number;
  riskTier?: RiskTier;
  size?: IntegrationSize;
}
