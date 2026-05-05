import axios, { AxiosError, type AxiosInstance } from "axios";

/**
 * Shared axios instance for browser-side HTTP. All handlers route through
 * this client so:
 *   - the base URL (same-origin relative paths) stays in one place,
 *   - the JSON content-type / accept headers are consistent,
 *   - error normalization (`extractErrorMessage`) is reused by every
 *     handler instead of being re-implemented in each `try / catch`.
 *
 * Server-side code (route handlers, edge functions) should NOT import
 * this module — it's tagged "use client" semantics by intent. For
 * outbound server-to-server calls just `import axios from "axios"`
 * and call `axios.get(...)` directly; there's nothing browser-specific
 * to share for those.
 */
export const http: AxiosInstance = axios.create({
  // Relative base — every request is to our own Next.js route handlers.
  // Leaving it empty means callers pass `"/api/..."` and the browser
  // resolves against the current origin.
  baseURL: "",
  // 30s is generous for local dev + the slowest route (sync, ~5s).
  timeout: 30_000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

/**
 * Pulls the most useful human-readable message out of an axios error.
 *
 * Priority:
 *   1. The server's JSON `error` field (our route handlers always emit this).
 *   2. The server's plain-text body (some routes return text).
 *   3. The HTTP status text + code, as a last-resort fallback.
 *   4. The original `Error.message` for non-axios errors (network, etc.).
 *
 * Returns a string so callers can `throw new Error(extractErrorMessage(...))`
 * with a single, friendly message regardless of how the failure happened.
 */
export function extractErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<unknown>;
    const responseBody = axiosError.response?.data;

    // Our routes return `{ error: "..." }`; surface that verbatim.
    if (
      responseBody &&
      typeof responseBody === "object" &&
      "error" in responseBody
    ) {
      const errorField = (responseBody as { error: unknown }).error;
      if (typeof errorField === "string" && errorField.trim().length > 0) {
        return errorField;
      }
    }
    // Some routes return plain text bodies.
    if (typeof responseBody === "string" && responseBody.trim().length > 0) {
      return responseBody;
    }

    if (axiosError.response) {
      return `${fallback} (${axiosError.response.status})`;
    }
    if (axiosError.message) return axiosError.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
