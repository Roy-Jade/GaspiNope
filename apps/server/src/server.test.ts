import { stat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Config } from "./core/config/config.ts";
import { startServer } from "./server.ts";
import { WEB_DIST_FIXTURE } from "./test-utils/paths.ts";
import { getFreePort, isPortOpen } from "./test-utils/ports.ts";
import { createTempDir, type TempDir } from "./test-utils/temp-dir.ts";

const BROKEN_MIGRATIONS = fileURLToPath(
  new URL("./core/db/fixtures/migrations-broken", import.meta.url),
);
const WITH_DOWN_MIGRATIONS = fileURLToPath(
  new URL("./core/db/fixtures/migrations-with-down", import.meta.url),
);

describe("startServer", () => {
  let tempDir: TempDir;

  beforeEach(async () => {
    tempDir = await createTempDir();
  });

  afterEach(async () => {
    await tempDir.cleanup();
  });

  // TC-00.14
  it("rejects before listening when a migration fails", async () => {
    const port = await getFreePort();
    const config: Config = {
      host: "127.0.0.1",
      port,
      logLevel: "silent",
      databasePath: join(tempDir.path, "startup.db"),
      webDistPath: WEB_DIST_FIXTURE,
    };

    await expect(
      startServer(config, { migrationsFolder: BROKEN_MIGRATIONS }),
    ).rejects.toThrow(/0002-broken/);
    expect(await isPortOpen(port)).toBe(false);
  });

  // TC-00.95
  it("rejects before listening when a migration exports down", async () => {
    const port = await getFreePort();
    const config: Config = {
      host: "127.0.0.1",
      port,
      logLevel: "silent",
      databasePath: join(tempDir.path, "with-down.db"),
      webDistPath: WEB_DIST_FIXTURE,
    };

    await expect(
      startServer(config, { migrationsFolder: WITH_DOWN_MIGRATIONS }),
    ).rejects.toThrow(/0002-with-down/);
    expect(await isPortOpen(port)).toBe(false);
  });

  // TC-00.83
  it("creates the missing parent folders of the database file", async () => {
    const databasePath = join(
      tempDir.path,
      "missing",
      "nested",
      "gaspinope.db",
    );
    const config: Config = {
      host: "127.0.0.1",
      port: await getFreePort(),
      logLevel: "silent",
      databasePath,
      webDistPath: WEB_DIST_FIXTURE,
    };

    const app = await startServer(config);
    try {
      const response = await app.inject({
        method: "GET",
        url: "/api/v1/health",
      });

      expect(response.statusCode).toBe(200);
      expect((await stat(databasePath)).isFile()).toBe(true);
    } finally {
      await app.close();
    }
  });
});
