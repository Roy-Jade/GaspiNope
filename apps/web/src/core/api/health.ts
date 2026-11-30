import { healthResponseSchema } from "@gaspinope/shared";

/** Relative URL: the API is always served from the page's origin. */
export const HEALTH_URL = "/api/v1/health";

/**
 * Beyond this delay the server counts as unavailable. Above SQLite's 5 s
 * busy timeout, which can legitimately delay an answer. Not an installation
 * setting: a Vite variable would be frozen at build time anyway.
 */
export const HEALTH_TIMEOUT_MS = 10_000;

export type ServerStatus = "available" | "unavailable";

export interface FetchServerStatusOptions {
  /** Defaults to HEALTH_TIMEOUT_MS. */
  timeoutMs?: number;
}

/**
 * Asks the server whether it (and its database) is available. Never throws:
 * an error status, a network failure, no answer within the delay or a body
 * not matching the shared schema all mean "unavailable".
 */
export async function fetchServerStatus(
  fetchFn: typeof fetch = (input, init) => fetch(input, init),
  options: FetchServerStatusOptions = {},
): Promise<ServerStatus> {
  try {
    // The signal also covers reading the body, not only the headers.
    const response = await fetchFn(HEALTH_URL, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(options.timeoutMs ?? HEALTH_TIMEOUT_MS),
    });
    if (!response.ok) {
      return "unavailable";
    }
    const body: unknown = await response.json();
    return healthResponseSchema.safeParse(body).success
      ? "available"
      : "unavailable";
  } catch {
    return "unavailable";
  }
}
