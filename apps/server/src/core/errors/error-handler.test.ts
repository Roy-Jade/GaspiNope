import { problemDetailsSchema } from "@gaspinope/shared";
import { describe, expect, it } from "vitest";
import { createLogCapture } from "../../test-utils/log-capture.ts";
import { createTestApp } from "../../test-utils/test-app.ts";

describe("error handling", () => {
  // TC-00.19, TC-00.25
  it.each(["/api/v1/does-not-exist", "/api/unknown"])(
    "answers 404 NOT_FOUND as Problem Details for %s, never the front page",
    async (url) => {
      const { app, db } = await createTestApp();

      try {
        const response = await app.inject({ method: "GET", url });

        expect(response.statusCode).toBe(404);
        expect(response.headers["content-type"]).toMatch(
          /^application\/problem\+json/,
        );
        const body = response.json<unknown>();
        expect(body).toMatchObject({ status: 404, code: "NOT_FOUND" });
        expect(body).toHaveProperty("type");
        expect(body).toHaveProperty("title");
        expect(problemDetailsSchema.safeParse(body).success).toBe(true);
        expect(response.body).not.toContain("WEB-DIST-FIXTURE-INDEX");
      } finally {
        await app.close();
        await db.destroy();
      }
    },
  );

  // TC-00.24, TC-00.25
  it("answers a generic 500 INTERNAL_ERROR and logs the full error on an unexpected failure", async () => {
    const logs = createLogCapture();
    const { app, db } = await createTestApp({
      logger: { level: "info", stream: logs.stream },
    });
    app.get("/api/v1/__test/crash", () => {
      throw new Error("secret detail /var/data");
    });

    try {
      const response = await app.inject({
        method: "GET",
        url: "/api/v1/__test/crash",
      });

      expect(response.statusCode).toBe(500);
      expect(response.headers["content-type"]).toMatch(
        /^application\/problem\+json/,
      );
      const body = response.json<unknown>();
      expect(body).toMatchObject({ status: 500, code: "INTERNAL_ERROR" });
      expect(problemDetailsSchema.safeParse(body).success).toBe(true);
      expect(response.body).not.toContain("secret detail");
      expect(response.body).not.toContain("/var/data");
      expect(response.body).not.toMatch(/\bat\s+\S+\s+\(|\.ts:\d+/);
      const errorLogs = logs
        .lines()
        .filter((line) => line.includes("secret detail /var/data"));
      expect(errorLogs.length).toBeGreaterThan(0);
      expect(errorLogs.some((line) => line.includes("stack"))).toBe(true);
    } finally {
      await app.close();
      await db.destroy();
    }
  });
});
