import { ApiError } from "@/lib/api/client";

/** A short, plain explanation of why a data request failed. */
export function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) {
      return "Your session has expired or you don't have access. Sign in again.";
    }
    if (error.status === 408 || error.status === 504) {
      return "The data service took too long to answer.";
    }
    if (error.status === 429) {
      return "Too many requests. Wait a moment, then try again.";
    }
    if (error.status >= 500) {
      return `The data service is having trouble (error ${error.status}).`;
    }
    return `The request failed (error ${error.status}).`;
  }
  // fetch() throws a TypeError when the server can't be reached at all.
  if (error instanceof TypeError) {
    return "Can't reach the data service. Check the connection or VPN.";
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Something went wrong while loading the data.";
}
