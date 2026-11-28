import { join } from "node:path";
import { healthResponseSchema, problemDetailsSchema } from "@gaspinope/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTempDir, type TempDir } from "../../test-utils/temp-dir.ts";
import { createTestApp } from "../../test-utils/test-app.ts";

describe("GET /api/v1/health", () => {
  let tempDir: TempDir;

  beforeEach(async () => {
    tempDir = await createTempDir();
  });

  afterEach(async () => {
    await tempDir.cleanup();
  });

  // TC-00.16
  it("answers 200 with exactly { status: ok } when the database is available", async () => {
    const { app, db } = await createTestApp();

    try {
      const response = await app.inject({
        method: "GET",
        url: "/api/v1/health",
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers["content-type"]).toMatch(/^application\/json/);
      const body = response.json<unknown>();
      expect(body).toStrictEqual({ status: "ok" });
      expect(healthResponseSchema.safeParse(body).success).toBe(true);
    } finally {
      await app.close();
      await db.destroy();
    }
  });

  // TC-00.17, TC-00.25
  it("answers 503 DATABASE_UNAVAILABLE without leaking details when the database is closed", async () => {
    const databasePath = join(tempDir.path, "closed.db");
    const { app, db } = await createTestApp({ databasePath });
    await app.ready();
    await db.destroy();

    try {
      const response = await app.inject({
        method: "GET",
        url: "/api/v1/health",
      });

      expect(response.statusCode).toBe(503);
      expect(response.headers["content-type"]).toMatch(
        /^application\/problem\+json/,
      );
      const body = response.json<unknown>();
      expect(body).toMatchObject({ status: 503, code: "DATABASE_UNAVAILABLE" });
      expect(problemDetailsSchema.safeParse(body).success).toBe(true);
      expect(response.body).not.toContain(databasePath);
      expect(response.body).not.toContain(tempDir.path);
      expect(response.body).not.toMatch(/sqlite|destroyed|not open/i);
    } finally {
      await app.close();
    }
  });

  // TC-00.18, TC-00.25
  it("never answers a POST with the health body", async () => {
    const { app, db } = await createTestApp();

    try {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/health",
      });

      expect([404, 405]).toContain(response.statusCode);
      expect(response.headers["content-type"]).toMatch(
        /^application\/problem\+json/,
      );
      const body = response.json<unknown>();
      expect(body).not.toEqual({ status: "ok" });
      expect(problemDetailsSchema.safeParse(body).success).toBe(true);
    } finally {
      await app.close();
      await db.destroy();
    }
  });
});
