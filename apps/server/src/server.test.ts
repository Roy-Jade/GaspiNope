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
});
