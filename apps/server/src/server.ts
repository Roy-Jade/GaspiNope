import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.ts";
import type { Config } from "./core/config/config.ts";
import { openDatabase } from "./core/db/database.ts";
import { MIGRATIONS_FOLDER, migrateToLatest } from "./core/db/migrate.ts";

export interface StartServerOptions {
  /** Defaults to the real migrations of the application. */
  migrationsFolder?: string;
}

/**
 * Opens the database, applies pending migrations, then listens. Rejects
 * before opening the port if anything fails (no half-started server).
 * Closing the returned instance also closes the database.
 */
export async function startServer(
  config: Config,
  options: StartServerOptions = {},
): Promise<FastifyInstance> {
  const db = openDatabase(config.databasePath);

  let app: FastifyInstance;
  try {
    await migrateToLatest(db, options.migrationsFolder ?? MIGRATIONS_FOLDER);
    app = await buildApp({
      db,
      webDistPath: config.webDistPath,
      logger: { level: config.logLevel },
    });
  } catch (error) {
    await db.destroy();
    throw error;
  }

  // Closing the database last also removes the -wal / -shm side files.
  app.addHook("onClose", async () => {
    await db.destroy();
  });

  try {
    await app.listen({ host: config.host, port: config.port });
  } catch (error) {
    await app.close();
    throw error;
  }
  return app;
}
