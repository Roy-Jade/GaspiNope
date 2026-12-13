import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { WEB_DIST_FIXTURE } from "./test-utils/paths.ts";
import { getFreePort, isPortOpen } from "./test-utils/ports.ts";
import {
  spawnServer,
  waitForHealthy,
  type ServerProcess,
} from "./test-utils/server-process.ts";
import { createTempDir, type TempDir } from "./test-utils/temp-dir.ts";

const PROCESS_TEST_TIMEOUT = 30_000;
const STARTUP_TIMEOUT = 15_000;

describe(
  "server process (node src/main.ts)",
  { timeout: PROCESS_TEST_TIMEOUT },
  () => {
    let tempDir: TempDir;
    let server: ServerProcess | undefined;

    beforeEach(async () => {
      tempDir = await createTempDir();
    });

    afterEach(async () => {
      server?.kill();
      server = undefined;
      await tempDir.cleanup();
    });

    async function startValidServer(): Promise<{
      port: number;
      databasePath: string;
    }> {
      const port = await getFreePort();
      const databasePath = join(tempDir.path, "process.db");
      server = spawnServer({
        HOST: "127.0.0.1",
        PORT: String(port),
        LOG_LEVEL: "silent",
        DATABASE_PATH: databasePath,
        WEB_DIST_PATH: WEB_DIST_FIXTURE,
      });
      await waitForHealthy(
        `http://127.0.0.1:${String(port)}/api/v1/health`,
        STARTUP_TIMEOUT,
      );
      return { port, databasePath };
    }

    // TC-00.7
    it("exits with a clear message and no stack trace when DATABASE_PATH is missing", async () => {
      const port = await getFreePort();
      server = spawnServer({
        HOST: "127.0.0.1",
        PORT: String(port),
        LOG_LEVEL: "silent",
      });

      const exitCode = await server.waitForExit(STARTUP_TIMEOUT);

      expect(exitCode).not.toBe(0);
      expect(server.stderr()).toContain("DATABASE_PATH");
      expect(server.stderr()).not.toMatch(/^\s+at\s/m);
      expect(await isPortOpen(port)).toBe(false);
    });

    // TC-00.33
    it("starts with native TypeScript and answers the health route over real HTTP", async () => {
      const { port } = await startValidServer();

      const response = await fetch(
        `http://127.0.0.1:${String(port)}/api/v1/health`,
      );

      expect(response.status).toBe(200);
      expect(await response.json()).toStrictEqual({ status: "ok" });
    });

    // TC-00.34, TC-00.35
    it.each(["SIGTERM", "SIGINT"] as const)(
      "shuts down cleanly on %s and closes the database",
      async (signal) => {
        const { databasePath } = await startValidServer();
        const running = server;
        if (running === undefined) {
          throw new Error("Server process not started");
        }
        // Precondition: the WAL file exists while the database is open.
        expect(existsSync(`${databasePath}-wal`)).toBe(true);

        running.child.kill(signal);
        const exitCode = await running.waitForExit(5_000);

        expect(exitCode).toBe(0);
        expect(existsSync(`${databasePath}-wal`)).toBe(false);
      },
    );
  },
);
