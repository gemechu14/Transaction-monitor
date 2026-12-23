/** Types for the integration pages, from the TM backend's /api/apis and /api/requests. */

export type ApiStage = "Requested" | "Design" | "Development" | "Testing" | "UAT" | "Production" | "Deprecated";
export type ApiEnvironment = "Test" | "UAT" | "Production";

/** A person on the integration team: anyone who can own an API or a request. */
export interface TeamMember {
  id: string;
  email: string;
  /** Display name, or the email when there is none. */
  name: string;
}

export interface CatalogApi {
  id: string;
  name: string;
  /** e.g. "v1.0" */
  version: string;
  /** The gateway path, e.g. "/transfers/internal". */
  context: string;
  domain: string;
  stage: ApiStage;
  environment: ApiEnvironment;
  description: string;
  ownerId: string | null;
  owner: TeamMember | null;
  /** WSO2 source ids of the consumer apps that call it. */
  consumers: string[];
  docUrl: string | null;
  createdAt: string;
  updatedAt: string;
  updatedBy: string | null;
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
  stage: ApiStage;
  environment: ApiEnvironment;
  description: string;
  ownerId: string | null;
  consumers: string[];
  docUrl: string | null;
}

export type RequestType = "NEW_API" | "CHANGE_API" | "ACCESS" | "SUPPORT";

export type RequestStage =
  | "TRIAGE"
  | "SCORING"
  | "DECISION"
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
  stage: RequestStage;
  /** Who or what it is waiting on, e.g. "Build"; null once finished. */
  step: string | null;
  requester: TeamMember;
  owner: TeamMember | null;
  /** Weighted 1–5; null until scored. */
  score: number | null;
  /** Place in the queue of open requests; null once finished. */
  queuePosition: number | null;
  /** "YYYY-MM-DD" */
  neededBy: string;
  targetDate: string | null;
  overdue: boolean;
  createdAt: string;
  updatedAt: string;
}

export type RequestGroup = "waiting" | "delivery" | "done" | "rejected";

export interface RequestListResponse {
  rows: IntegrationRequest[];
  counts: Record<RequestGroup, number>;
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
  /** "YYYY-MM-DD" */
  neededBy: string;
  expectedVolume: number | null;
  expectedValue: number | null;
}
