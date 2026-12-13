import { expect, test, type Page } from "@playwright/test";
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

/** Width of WCAG 1.4.10 reflow, with the text enlarged to 200 % (1.4.4). */
const NARROW_VIEWPORT = { width: 320, height: 640 };

/**
 * Simulates the browser's text size setting at 200 %: every size of the
 * global CSS is relative to the root font size. Not equivalent to Safari
 * iOS text zoom, which the manual checklist covers.
 */
async function enlargeText(page: Page): Promise<void> {
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
}

function readOverflow(page: Page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const heading = document.querySelector("h1");
    return {
      documentWidth: root.scrollWidth,
      viewportWidth: root.clientWidth,
      headingContentWidth: heading?.scrollWidth ?? Number.NaN,
      headingBoxWidth: heading?.clientWidth ?? Number.NaN,
      headingRight: heading?.getBoundingClientRect().right ?? Number.NaN,
    };
  });
}

test.describe("enlarged text on a narrow screen", () => {
  test.use({ viewport: NARROW_VIEWPORT });

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toHaveText("Serveur disponible");
    await enlargeText(page);
  });

  // TC-00.86
  test("does not scroll horizontally nor clip the title at 320 px with 200 % text", async ({
    page,
  }) => {
    const overflow = await readOverflow(page);

    expect(overflow.documentWidth).toBeLessThanOrEqual(overflow.viewportWidth);
    expect(overflow.headingContentWidth).toBeLessThanOrEqual(
      overflow.headingBoxWidth,
    );
    expect(overflow.headingRight).toBeLessThanOrEqual(overflow.viewportWidth);
  });

  // TC-00.87
  test("keeps the title read as GaspiNope at 320 px with 200 % text", async ({
    page,
  }) => {
    const heading = page.getByRole("heading", { level: 1 });

    await expect(
      page.getByRole("heading", { level: 1, name: "GaspiNope", exact: true }),
    ).toBeVisible();
    expect(await heading.textContent()).toBe("GaspiNope");
  });

  // TC-00.88
  test("wraps a very long word instead of scrolling horizontally", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const paragraph = document.createElement("p");
      paragraph.textContent = "a".repeat(60);
      document.querySelector("main")?.append(paragraph);
    });

    const overflow = await readOverflow(page);

    expect(overflow.documentWidth).toBeLessThanOrEqual(overflow.viewportWidth);
  });
});
