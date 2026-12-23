import { AuthApiError } from "@/lib/api/auth-client";
import { ApiError } from "@/lib/api/client";

export type ErrorKind = "offline" | "access" | "missing" | "slow" | "busy" | "server" | "request" | "unknown";

export interface ErrorExplanation {
  kind: ErrorKind;
  /** What happened, in a sentence. */
  message: string;
  /** What the person can do about it. */
  hint: string;
  /** The HTTP status, for whoever they report it to. */
  status: number | null;
}

/** The HTTP status of a failed request, from either API client. */
function statusOf(error: unknown): number | null {
  if (error instanceof ApiError || error instanceof AuthApiError) return error.status;
  return null;
}

/** Why a data request failed and what to do, in plain words. */
export function explainError(error: unknown): ErrorExplanation {
  const status = statusOf(error);
  // fetch() throws a TypeError when the server can't be reached at all.
  if (status === null && error instanceof TypeError) {
    return { kind: "offline", status, message: "We can't reach the server.", hint: "Check your connection or VPN, then try again." };
  }
  if (status === 401 || status === 403) {
    return {
      kind: "access",
      status,
      message: "Your session ended, or this isn't open to your role.",
      hint: "Sign in again. If it still shows, ask the manager for access.",
    };
  }
  if (status === 404) {
    return { kind: "missing", status, message: "We couldn't find it.", hint: "It may have been deleted, or the link is old." };
  }
  if (status === 408 || status === 504) {
    return { kind: "slow", status, message: "The server took too long to answer.", hint: "Try again in a moment." };
  }
  if (status === 429) {
    return { kind: "busy", status, message: "Too many requests at once.", hint: "Wait a few seconds, then try again." };
  }
  if (status !== null && status >= 500) {
    return {
      kind: "server",
      status,
      message: "Something went wrong on our side. It's not you.",
      hint: "Try again in a moment. If it keeps happening, tell the integration team.",
    };
  }
  if (status !== null) {
    const detail = error instanceof Error && error.message ? error.message : "The request was refused.";
    return { kind: "request", status, message: detail, hint: "Check what you entered and try again." };
  }
  return { kind: "unknown", status, message: "Something went wrong while loading.", hint: "Try again in a moment." };
}

/** A short, plain explanation of why a data request failed. */
export function describeError(error: unknown): string {
  return explainError(error).message;
}
