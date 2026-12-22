import { authFetch } from "@/lib/api/auth-client";
import type {
  DirectiveActionId,
  DirectiveDetailResponse,
  DirectivesResponse,
  DirectiveState,
  NewDirectivePayload,
} from "@/types/directives";

const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });
const directive = (id: string) => `/api/directives/${encodeURIComponent(id)}`;

export function listDirectives(): Promise<DirectivesResponse> {
  return authFetch("/api/directives");
}

/** Directors only: an order to the integration manager. */
export function issueDirective(payload: NewDirectivePayload): Promise<{ id: string }> {
  return authFetch("/api/directives", json("POST", payload));
}

export function getDirective(id: string): Promise<DirectiveDetailResponse> {
  return authFetch(directive(id));
}

/** Accept, report, confirm, send back or cancel; some steps need a note. */
export function advanceDirective(id: string, action: DirectiveActionId, note = ""): Promise<{ state: DirectiveState }> {
  return authFetch(`${directive(id)}/advance`, json("POST", { action, note }));
}

export function addDirectiveComment(id: string, text: string): Promise<{ id: string }> {
  return authFetch(`${directive(id)}/comments`, json("POST", { text }));
}
