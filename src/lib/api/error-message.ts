import { AuthApiError } from "@/lib/api/auth-client";
import { ApiError } from "@/lib/api/client";

export type ErrorKind = "offline" | "access" | "missing" | "slow" | "busy" | "server" | "request" | "unknown";

export interface ErrorExplanation {
  kind: ErrorKind;
  /** Replaces the page's "X couldn't load" title, e.g. "Not found"; null keeps it. */
  title: string | null;
  /** What happened, in one sentence. */
  message: string;
  /** The HTTP status, if there was one. */
  status: number | null;
}

/** The HTTP status of a failed request, from either API client. */
function statusOf(error: unknown): number | null {
  if (error instanceof ApiError || error instanceof AuthApiError) return error.status;
  return null;
}

/** A title of its own for errors where "X couldn't load" reads wrong. */
const TITLES: Partial<Record<ErrorKind, string>> = {
  missing: "Not found",
  access: "No access",
  offline: "You're offline",
};

const MESSAGES: Record<Exclude<ErrorKind, "request">, string> = {
  offline: "We can't reach the server. Check your connection, then try again.",
  access: "You don't have permission to see this. Ask the manager if you need it.",
  missing: "It may have been removed, or the link is wrong.",
  slow: "The server is taking too long to answer. Try again in a moment.",
  busy: "There are too many requests right now. Wait a moment, then try again.",
  server: "The server ran into a problem while loading this. Try again in a moment.",
  unknown: "Something unexpected happened while loading this. Try again.",
};

/** The server's own sentence, e.g. "Request not found", when it gave one. */
function serverSentence(error: unknown): string | null {
  const text = error instanceof Error ? error.message.trim() : "";
  return /^[A-Z][^{}<>]{3,200}$/.test(text) && !/^(Internal|HTTP)\b|failed with status/i.test(text) ? text : null;
}

function kindOf(error: unknown, status: number | null): ErrorKind {
  // fetch() throws a TypeError when the server can't be reached at all.
  if (status === null) return error instanceof TypeError ? "offline" : "unknown";
  if (status === 401 || status === 403) return "access";
  if (status === 404) return "missing";
  if (status === 408 || status === 504) return "slow";
  if (status === 429) return "busy";
  if (status >= 500) return "server";
  return "request";
}

/** Why a data request failed, in one plain sentence. */
export function explainError(error: unknown): ErrorExplanation {
  const status = statusOf(error);
  const kind = kindOf(error, status);
  const server = serverSentence(error);
  let message: string;
  if (kind === "request") message = server ?? "The server turned this request down.";
  else if (kind === "missing" && server) message = `${server.replace(/\.$/, "")}. It may have been removed, or the link is wrong.`;
  else message = MESSAGES[kind];
  return { kind, title: TITLES[kind] ?? null, message, status };
}

/** A short, plain explanation of why a data request failed. */
export function describeError(error: unknown): string {
  return explainError(error).message;
}

const SAVE_MESSAGES: Record<Exclude<ErrorKind, "request" | "missing">, string> = {
  offline: "We can't reach the server, so it wasn't saved. Check your connection, then try again.",
  access: "You don't have permission to do this. Ask the manager if you need it.",
  slow: "The server took too long to answer. Reload the page to see if it was saved before trying again.",
  busy: "There are too many requests right now. Wait a moment, then try again.",
  server: "The server ran into a problem, so it wasn't saved. Try again in a moment.",
  unknown: "Something unexpected happened, so it wasn't saved. Try again.",
};

/**
 * Why a save, send or delete failed, in plain words, e.g. "Request not found. It may have been
 * deleted since you opened it. Reload the page." Uses the server's own sentence when it gave one.
 */
export function explainSaveError(error: unknown): string {
  const status = statusOf(error);
  const kind = kindOf(error, status);
  const server = serverSentence(error);
  if (status === 401) return "You've been signed out. Sign in again, then try once more.";
  if (kind === "missing") {
    return `${(server ?? "It wasn't found").replace(/\.$/, "")}. It may have been deleted since you opened it. Reload the page to see what's there now.`;
  }
  if (kind === "request") return server ?? "The server turned this down. Check what you entered, then try again.";
  // A 403 with its own reason ("Only the owner can ...") says more than the general sentence.
  if (status === 403 && server && server !== "Forbidden" && !/^One of these roles/.test(server)) return server;
  return SAVE_MESSAGES[kind];
}
