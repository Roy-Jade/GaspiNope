import { expect, test } from "@playwright/test";
import {
  HEALTH_PATH,
  abortHealth,
  delayHealth,
  stubHealth,
  stubHealthUnavailable,
} from "./support/health-routes.ts";

const AVAILABLE = "Serveur disponible";
const UNAVAILABLE = "Serveur indisponible";
const CHECKING = "Vérification du serveur…";

test.describe("home page", () => {
  // TC-00.36
  test("shows the title and the available server status", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(
      page.getByRole("heading", { level: 1, name: "GaspiNope" }),
    ).toBeVisible();
    await expect(page.getByRole("status")).toHaveText(AVAILABLE);
  });

  // TC-00.37
  test("shows the unavailable status on a 503 health response", async ({
    page,
  }) => {
    await stubHealthUnavailable(page);

    await page.goto("/");

    await expect(page.getByRole("status")).toHaveText(UNAVAILABLE);
  });

  // TC-00.38
  test("shows the unavailable status on a network error", async ({ page }) => {
    await abortHealth(page);

    await page.goto("/");

    await expect(page.getByRole("status")).toHaveText(UNAVAILABLE);
  });

  // TC-00.39
  test("shows the unavailable status on a non-conforming 200 response", async ({
    page,
  }) => {
    await stubHealth(page, 200, { status: "ko" });

    await page.goto("/");

    await expect(page.getByRole("status")).toHaveText(UNAVAILABLE);
  });

  // TC-00.40
  test("shows the status region with a waiting text before the health response", async ({
    page,
  }) => {
    const health = await delayHealth(page);

    await page.goto("/");

    await expect(page.getByRole("status")).toHaveText(CHECKING);
    health.release();
    await expect(page.getByRole("status")).toHaveText(AVAILABLE);
  });

  // TC-00.85 (validated: the real delay is awaited, about 10 s)
  test("shows the unavailable status when the server does not answer in time", async ({
    page,
  }) => {
    test.setTimeout(40_000);
    // Held and never released: the server never answers.
    await delayHealth(page);

    await page.goto("/");

    await expect(page.getByRole("status")).toHaveText(CHECKING);
    await expect(page.getByRole("status")).toHaveText(UNAVAILABLE, {
      timeout: 25_000,
    });
  });

  // TC-00.41
  test("calls the health API with a relative URL on the page origin", async ({
    page,
  }) => {
    const healthRequest = page.waitForRequest((request) =>
      request.url().includes(HEALTH_PATH),
    );

    await page.goto("/");

    const request = await healthRequest;
    const requestUrl = new URL(request.url());
    expect(requestUrl.origin).toBe(new URL(page.url()).origin);
    expect(requestUrl.pathname).toBe(HEALTH_PATH);
  });

  // TC-00.43
  test("follows the dark color scheme", async ({ page }) => {
    const readColors = () =>
      page.evaluate(() => {
        const transparent = "rgba(0, 0, 0, 0)";
        const bodyBackground = getComputedStyle(document.body).backgroundColor;
        const rootStyle = getComputedStyle(document.documentElement);
        return {
          colorScheme: rootStyle.colorScheme,
          background:
            bodyBackground !== transparent && bodyBackground !== "transparent"
              ? bodyBackground
              : rootStyle.backgroundColor,
        };
      });
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    const light = await readColors();

    await page.emulateMedia({ colorScheme: "dark" });
    const dark = await readColors();

    expect(dark.colorScheme).toContain("dark");
    expect(dark.background).not.toBe("rgba(0, 0, 0, 0)");
    expect(dark.background).not.toBe(light.background);
  });

  // TC-00.44
  test("loads without console errors or failed requests", async ({ page }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") {
        problems.push(`console: ${message.text()}`);
      }
    });
    page.on("pageerror", (error) => {
      problems.push(`page error: ${error.message}`);
    });
    page.on("requestfailed", (request) => {
      problems.push(`request failed: ${request.url()}`);
    });
    page.on("response", (response) => {
      if (response.status() >= 400) {
        problems.push(`HTTP ${String(response.status())}: ${response.url()}`);
      }
    });

    await page.goto("/");
    await expect(page.getByRole("status")).toHaveText(AVAILABLE);

    expect(problems).toEqual([]);
  });
});
