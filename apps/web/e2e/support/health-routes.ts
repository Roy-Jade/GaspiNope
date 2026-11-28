import type { Page } from "@playwright/test";

export const HEALTH_PATH = "/api/v1/health";
const HEALTH_GLOB = `**${HEALTH_PATH}`;

/** Answers the health request with the given status and JSON body. */
export async function stubHealth(
  page: Page,
  status: number,
  body: unknown,
  contentType = "application/json",
): Promise<void> {
  await page.route(HEALTH_GLOB, (route) =>
    route.fulfill({ status, contentType, body: JSON.stringify(body) }),
  );
}

/** Answers the health request with a 503 Problem Details. */
export async function stubHealthUnavailable(page: Page): Promise<void> {
  await stubHealth(
    page,
    503,
    {
      type: "about:blank",
      title: "Service Unavailable",
      status: 503,
      code: "DATABASE_UNAVAILABLE",
    },
    "application/problem+json",
  );
}

/** Makes the health request fail at network level. */
export async function abortHealth(page: Page): Promise<void> {
  await page.route(HEALTH_GLOB, (route) => route.abort("failed"));
}

/**
 * Holds the health request until `release()` is called, then lets it reach
 * the real server.
 */
export async function delayHealth(
  page: Page,
): Promise<{ release: () => void }> {
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(HEALTH_GLOB, async (route) => {
    await released;
    await route.continue();
  });
  return {
    release: () => {
      release();
    },
  };
}
