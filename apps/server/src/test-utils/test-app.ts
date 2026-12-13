import type { FastifyInstance, FastifyServerOptions } from "fastify";
import type { Kysely } from "kysely";
import { buildApp } from "../app.ts";
import { openDatabase, type Database } from "../core/db/database.ts";
import { WEB_DIST_FIXTURE } from "./paths.ts";

export interface TestAppOptions {
  /** Defaults to an in-memory database (a fresh one per call). */
  databasePath?: string;
  /** Defaults to the minimal front build fixture. */
  webDistPath?: string;
  logger?: FastifyServerOptions["logger"];
}

export interface TestApp {
  app: FastifyInstance;
  db: Kysely<Database>;
}

/** Builds the real application on a real SQLite database. */
export async function createTestApp(
  options: TestAppOptions = {},
): Promise<TestApp> {
  const db = openDatabase(options.databasePath ?? ":memory:");
  const app = await buildApp({
    db,
    webDistPath: options.webDistPath ?? WEB_DIST_FIXTURE,
    logger: options.logger ?? false,
  });
  return { app, db };
}
