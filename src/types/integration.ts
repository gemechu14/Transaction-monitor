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
