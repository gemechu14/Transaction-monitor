import { authFetch } from "@/lib/api/auth-client";
import type {
  IncidentActionId,
  IncidentDetailResponse,
  IncidentsResponse,
  IncidentState,
  NewIncidentPayload,
} from "@/types/incidents";

const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });
const incident = (id: string) => `/api/incidents/${encodeURIComponent(id)}`;

/** Open incidents, or every one with `all`. */
export function listIncidents(all = false): Promise<IncidentsResponse> {
  return authFetch(`/api/incidents${all ? "?all=1" : ""}`);
}

/** With no owner chosen, whoever is on call owns it. */
export function reportIncident(payload: NewIncidentPayload): Promise<{ id: string }> {
  return authFetch("/api/incidents", json("POST", payload));
}

export function getIncident(id: string): Promise<IncidentDetailResponse> {
  return authFetch(incident(id));
}

export function advanceIncident(id: string, action: IncidentActionId, note = ""): Promise<{ state: IncidentState }> {
  return authFetch(`${incident(id)}/advance`, json("POST", { action, note }));
}

export function addIncidentNote(id: string, text: string): Promise<{ ok: true }> {
  return authFetch(`${incident(id)}/notes`, json("POST", { text }));
}
