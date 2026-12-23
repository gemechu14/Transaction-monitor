import { AuthApiError } from "@/lib/api/auth-client";
import { ApiError } from "@/lib/api/client";

export type ErrorKind = "offline" | "access" | "missing" | "slow" | "busy" | "server" | "request" | "unknown";

export interface ErrorExplanation {
  kind: ErrorKind;
  /** What happened, in a few words. */
  message: string;
  /** The HTTP status, if there was one. */
  status: number | null;
}

/** The HTTP status of a failed request, from either API client. */
function statusOf(error: unknown): number | null {
  if (error instanceof ApiError || error instanceof AuthApiError) return error.status;
  return null;
}

const MESSAGES: Record<Exclude<ErrorKind, "request">, string> = {
  offline: "Can't reach the server.",
  access: "You don't have access to this.",
  missing: "It wasn't found.",
  slow: "The server took too long.",
  busy: "Too many requests right now.",
  server: "Something went wrong.",
  unknown: "Something went wrong.",
};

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

/** Why a data request failed, in a few plain words. */
export function explainError(error: unknown): ErrorExplanation {
  const status = statusOf(error);
  const kind = kindOf(error, status);
  const message =
    kind === "request" ? (error instanceof Error && error.message) || "The request was refused." : MESSAGES[kind];
  return { kind, message, status };
}

/** A short, plain explanation of why a data request failed. */
export function describeError(error: unknown): string {
  return explainError(error).message;
}
