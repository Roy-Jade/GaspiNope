import { expect, test } from "@playwright/test";
import { expectNoA11yViolations } from "./support/axe.ts";
import { stubHealthUnavailable } from "./support/health-routes.ts";

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`accessibility (${colorScheme} mode)`, () => {
    test.use({ colorScheme });

    // TC-00.42
    test("has no axe violation with the server available", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByRole("status")).toHaveText("Serveur disponible");

      await expectNoA11yViolations(page);
    });

    // TC-00.42
    test("has no axe violation with the server unavailable", async ({
      page,
    }) => {
      await stubHealthUnavailable(page);
      await page.goto("/");
      await expect(page.getByRole("status")).toHaveText("Serveur indisponible");

      await expectNoA11yViolations(page);
    });
  });
}
