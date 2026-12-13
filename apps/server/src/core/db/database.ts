import SQLite from "better-sqlite3";
import { CamelCasePlugin, Kysely, SqliteDialect } from "kysely";

/**
 * Tables of the application, as seen from the code (camelCase columns).
 * No business table yet: each block adds its own, alongside its migration,
 * and replaces this placeholder with an interface listing the tables.
 */
export type Database = Record<string, never>;

/**
 * Kysely only closes its driver if a query initialized it: a database
 * destroyed before its first query would keep its SQLite handle (and file
 * lock) open. Closing the handle explicitly makes `destroy()` reliable.
 */
class SqliteKysely extends Kysely<Database> {
  readonly #sqlite: SQLite.Database;

  constructor(sqlite: SQLite.Database) {
    super({
      dialect: new SqliteDialect({ database: sqlite }),
      // Columns are snake_case in SQL, camelCase in the code (data.md).
      plugins: [new CamelCasePlugin()],
    });
    this.#sqlite = sqlite;
  }

  override async destroy(): Promise<void> {
    await super.destroy();
    if (this.#sqlite.open) {
      this.#sqlite.close();
    }
  }
}

/**
 * Opens the SQLite database and applies the settings of data.md.
 * Kysely's SQLite dialect uses this single connection for every query, so
 * the pragmas below hold for the whole lifetime of the returned instance.
 */
export function openDatabase(path: string): Kysely<Database> {
  const sqlite = new SQLite(path);
  // Off by default in SQLite: foreign keys would not be checked at all.
  sqlite.pragma("foreign_keys = ON");
  // Readers and the writer no longer block each other.
  sqlite.pragma("journal_mode = WAL");
  // Wait for a lock instead of failing immediately.
  sqlite.pragma("busy_timeout = 5000");
  // Recommended with WAL: durable enough, much faster than FULL.
  sqlite.pragma("synchronous = NORMAL");

  return new SqliteKysely(sqlite);
}
