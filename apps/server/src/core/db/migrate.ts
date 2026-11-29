import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Kysely } from "kysely";
import type { Database } from "./database.ts";
import {
  FileMigrationProvider,
  Migrator,
  type Migration,
  type MigrationProvider,
} from "kysely/migration";

/** Real migrations of the application: `NNNN-short-name.ts`, never edited once merged. */
export const MIGRATIONS_FOLDER = fileURLToPath(
  new URL("./migrations", import.meta.url),
);

/**
 * Kysely's SQLite dialect does not run migrations in a transaction: a
 * migration failing halfway would leave its first statements applied.
 * Each migration is therefore wrapped in its own transaction, so a failing
 * one leaves no trace while the previous ones stay applied.
 */
class TransactionalMigrationProvider implements MigrationProvider {
  readonly #inner: MigrationProvider;

  constructor(inner: MigrationProvider) {
    this.#inner = inner;
  }

  async getMigrations(): Promise<Record<string, Migration>> {
    const migrations = await this.#inner.getMigrations();
    return Object.fromEntries(
      Object.entries(migrations).map(([name, migration]) => [
        name,
        {
          up: (db) => db.transaction().execute((trx) => migration.up(trx)),
        },
      ]),
    );
  }
}

/**
 * Applies, in name order, every migration of `folder` not applied yet.
 * Rejects with an error naming the faulty migration if one fails.
 */
export async function migrateToLatest(
  db: Kysely<Database>,
  folder: string,
): Promise<void> {
  const migrator = new Migrator({
    db,
    provider: new TransactionalMigrationProvider(
      new FileMigrationProvider({
        fs,
        path,
        migrationFolder: folder,
        // File URLs: plain absolute paths are not valid import specifiers everywhere.
        import: (filePath) => import(pathToFileURL(filePath).href),
      }),
    ),
  });

  const { error, results = [] } = await migrator.migrateToLatest();
  if (error !== undefined) {
    const failed = results.find((result) => result.status === "Error");
    const name = failed?.migrationName ?? "(unknown migration)";
    const reason = error instanceof Error ? `: ${error.message}` : "";
    throw new Error(`Migration ${name} failed${reason}`, { cause: error });
  }
}
