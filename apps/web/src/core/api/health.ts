import { healthResponseSchema } from "@gaspinope/shared";

/** Relative URL: the API is always served from the page's origin. */
export const HEALTH_URL = "/api/v1/health";

export type ServerStatus = "available" | "unavailable";

/**
 * Asks the server whether it (and its database) is available. Never throws:
 * an error status, a network failure or a body not matching the shared
 * schema all mean "unavailable".
 */
export async function fetchServerStatus(
  fetchFn: typeof fetch = (input, init) => fetch(input, init),
): Promise<ServerStatus> {
  try {
    const response = await fetchFn(HEALTH_URL, {
      headers: { accept: "application/json" },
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
