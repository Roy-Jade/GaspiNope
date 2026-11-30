import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import type { Kysely } from "kysely";
import { problemDetailsSchema } from "@gaspinope/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "./core/db/database.ts";
import { createLogCapture } from "./test-utils/log-capture.ts";
import {
  OUTSIDE_WEB_DIST_MARKER,
  WEB_DIST_FIXTURE,
} from "./test-utils/paths.ts";
import { createTestApp } from "./test-utils/test-app.ts";

describe("front static files", () => {
  let app: FastifyInstance;
  let db: Kysely<Database>;

  beforeEach(async () => {
    ({ app, db } = await createTestApp());
  });

  afterEach(async () => {
    await app.close();
    await db.destroy();
  });

  // TC-00.28
  it("serves index.html on /", async () => {
    const indexHtml = await readFile(
      join(WEB_DIST_FIXTURE, "index.html"),
      "utf8",
    );

    const response = await app.inject({ method: "GET", url: "/" });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toMatch(/^text\/html/);
    expect(response.body).toBe(indexHtml);
  });

  // TC-00.29
  it("serves JavaScript assets with a JavaScript content type", async () => {
    const response = await app.inject({ method: "GET", url: "/assets/app.js" });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toMatch(
      /^(text|application)\/javascript/,
    );
    expect(response.body).toContain("WEB-DIST-FIXTURE-JS");
  });

  // TC-00.29
  it("serves CSS assets with a CSS content type", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/assets/app.css",
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toMatch(/^text\/css/);
  });

  // TC-00.30 (validated rule: no SPA fallback for a path whose last segment has an extension)
  it.each([
    "/../package.json",
    "/%2e%2e/%2e%2e/package.json",
    "/../outside-web-dist.txt",
    "/%2e%2e/outside-web-dist.txt",
    "/..%2foutside-web-dist.txt",
  ])("never serves a file outside the served folder for %s", async (url) => {
    const response = await app.inject({ method: "GET", url });

    expect(response.statusCode).toBe(404);
    expect(response.body).not.toContain(OUTSIDE_WEB_DIST_MARKER);
    expect(response.body).not.toContain("@gaspinope/server");
  });

  // TC-00.30 (validated rule: a missing asset is a 404, not index.html)
  it("answers 404 for a missing file with an extension", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/assets/missing.js",
    });

    expect(response.statusCode).toBe(404);
    expect(response.body).not.toContain("WEB-DIST-FIXTURE-INDEX");
  });

  // TC-00.31
  it("falls back to index.html for an unknown path without extension outside /api", async () => {
    const indexHtml = await readFile(
      join(WEB_DIST_FIXTURE, "index.html"),
      "utf8",
    );

    const response = await app.inject({
      method: "GET",
      url: "/chemin/inexistant",
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toMatch(/^text\/html/);
    expect(response.body).toBe(indexHtml);
  });
});

describe("static files with unsatisfiable conditional headers", () => {
  const cases = [
    { id: "TC-00.78", header: { range: "bytes=999999-" }, status: 416 },
    { id: "TC-00.79", header: { "if-match": '"nope"' }, status: 412 },
  ] as const;

  // TC-00.78, TC-00.79
  it.each(cases)(
    "answers $status VALIDATION_ERROR as Problem Details ($id)",
    async ({ header, status }) => {
      const { app, db } = await createTestApp();

      try {
        const response = await app.inject({
          method: "GET",
          url: "/assets/app.js",
          headers: header,
        });

        expect(response.statusCode).toBe(status);
        expect(response.headers["content-type"]).toMatch(
          /^application\/problem\+json/,
        );
        const body = response.json<unknown>();
        expect(body).toMatchObject({ status, code: "VALIDATION_ERROR" });
        expect(problemDetailsSchema.safeParse(body).success).toBe(true);
      } finally {
        await app.close();
        await db.destroy();
      }
    },
  );

  // TC-00.80
  it.each(cases)(
    "logs the $status client error as a warning without stack trace ($id)",
    async ({ header }) => {
      const logs = createLogCapture();
      const { app, db } = await createTestApp({
        logger: { level: "info", stream: logs.stream },
      });

      try {
        await app.inject({
          method: "GET",
          url: "/assets/app.js",
          headers: header,
        });

        const entries = logs.entries();
        const warnings = entries.filter((entry) => entry.level === 40);
        expect(warnings.length).toBeGreaterThan(0);
        expect(
          warnings.some((entry) => JSON.stringify(entry).includes('"stack"')),
        ).toBe(false);
        expect(entries.filter((entry) => Number(entry.level) >= 50)).toEqual(
          [],
        );
      } finally {
        await app.close();
        await db.destroy();
      }
    },
  );
});

describe("missing front build", () => {
  // TC-00.32
  it("still serves the API and logs a warning naming the missing folder", async () => {
    const missingDist = join(WEB_DIST_FIXTURE, "does-not-exist");
    const logs = createLogCapture();
    const { app, db } = await createTestApp({
      webDistPath: missingDist,
      logger: { level: "warn", stream: logs.stream },
    });

    try {
      const response = await app.inject({
        method: "GET",
        url: "/api/v1/health",
      });

      expect(response.statusCode).toBe(200);
      const warnings = logs
        .entries()
        .filter(
          (entry) =>
            entry.level === 40 && JSON.stringify(entry).includes(missingDist),
        );
      expect(warnings.length).toBeGreaterThan(0);
    } finally {
      await app.close();
      await db.destroy();
    }
  });
});
