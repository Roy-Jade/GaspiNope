import { join } from "node:path";
import { sql, type Kysely } from "kysely";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTempDir, type TempDir } from "../../test-utils/temp-dir.ts";
import { openDatabase, type Database } from "./database.ts";

async function readPragma(
  db: Kysely<Database>,
  name: string,
): Promise<unknown> {
  const result = await sql<
    Record<string, unknown>
  >`PRAGMA ${sql.raw(name)}`.execute(db);
  const row = result.rows[0];
  return row === undefined ? undefined : Object.values(row)[0];
}

describe("openDatabase", () => {
  let tempDir: TempDir;

  beforeEach(async () => {
    tempDir = await createTempDir();
  });

  afterEach(async () => {
    await tempDir.cleanup();
  });

  // TC-00.8 (temporary file: WAL does not exist for in-memory databases)
  it("applies the SQLite settings of data.md on every connection", async () => {
    const db = openDatabase(join(tempDir.path, "settings.db"));

    try {
      expect(await readPragma(db, "foreign_keys")).toBe(1);
      expect(await readPragma(db, "journal_mode")).toBe("wal");
      expect(await readPragma(db, "busy_timeout")).toBe(5000);
      expect(await readPragma(db, "synchronous")).toBe(1);
    } finally {
      await db.destroy();
    }
  });

  // TC-00.9
  it("enforces foreign keys", async () => {
    const db = openDatabase(":memory:");

    try {
      await sql`CREATE TABLE parents (id INTEGER PRIMARY KEY)`.execute(db);
      await sql`CREATE TABLE children (id INTEGER PRIMARY KEY, parent_id INTEGER NOT NULL REFERENCES parents (id))`.execute(
        db,
      );

      await expect(
        sql`INSERT INTO children (id, parent_id) VALUES (1, 42)`.execute(db),
      ).rejects.toThrow(/FOREIGN KEY/i);
    } finally {
      await db.destroy();
    }
  });
});
