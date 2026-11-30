import { fileURLToPath } from "node:url";
import { sql, type Kysely } from "kysely";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openDatabase, type Database } from "./database.ts";
import { MIGRATIONS_FOLDER, migrateToLatest } from "./migrate.ts";

function fixtureFolder(name: string): string {
  return fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));
}

const ORDERED = fixtureFolder("migrations-ordered");
const EXTENDED = fixtureFolder("migrations-extended");
const BROKEN = fixtureFolder("migrations-broken");
const WITH_DOWN = fixtureFolder("migrations-with-down");

async function appliedMigrations(db: Kysely<Database>): Promise<string[]> {
  const result = await sql<{
    name: string;
  }>`SELECT name FROM kysely_migration ORDER BY name`.execute(db);
  return result.rows.map((row) => row.name);
}

async function schemaSnapshot(
  db: Kysely<Database>,
): Promise<{ name: string; sql: string | null }[]> {
  const result = await sql<{
    name: string;
    sql: string | null;
  }>`SELECT name, sql FROM sqlite_master ORDER BY type, name`.execute(db);
  return result.rows;
}

async function tableNames(db: Kysely<Database>): Promise<string[]> {
  const result = await sql<{
    name: string;
  }>`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`.execute(
    db,
  );
  return result.rows.map((row) => row.name);
}

describe("migrateToLatest", () => {
  let db: Kysely<Database>;

  beforeEach(() => {
    db = openDatabase(":memory:");
  });

  afterEach(async () => {
    await db.destroy();
  });

  // TC-00.10
  it("applies every migration in numeric order on a fresh database", async () => {
    await migrateToLatest(db, ORDERED);

    expect(await appliedMigrations(db)).toEqual([
      "0001-create-households",
      "0002-create-members",
      "0010-add-members-index",
    ]);
  });

  // TC-00.11
  it("reapplies nothing when run again on the same database", async () => {
    await migrateToLatest(db, ORDERED);
    const before = await schemaSnapshot(db);
    const appliedBefore =
      await sql`SELECT * FROM kysely_migration ORDER BY name`.execute(db);

    await migrateToLatest(db, ORDERED);

    expect(await schemaSnapshot(db)).toEqual(before);
    const appliedAfter =
      await sql`SELECT * FROM kysely_migration ORDER BY name`.execute(db);
    expect(appliedAfter.rows).toEqual(appliedBefore.rows);
  });

  // TC-00.12
  it("applies only the new migration when one is added", async () => {
    await migrateToLatest(db, ORDERED);

    await migrateToLatest(db, EXTENDED);

    expect(await appliedMigrations(db)).toEqual([
      "0001-create-households",
      "0002-create-members",
      "0010-add-members-index",
      "0011-add-notes",
    ]);
    expect(await tableNames(db)).toContain("notes");
  });

  // TC-00.13
  it("rejects with an error naming the faulty migration", async () => {
    await expect(migrateToLatest(db, BROKEN)).rejects.toThrow(/0002-broken/);
  });

  // TC-00.13
  it("leaves no trace of the faulty migration and keeps the database usable", async () => {
    await migrateToLatest(db, BROKEN).catch(() => undefined);

    expect(await appliedMigrations(db)).toEqual(["0001-create-households"]);
    expect(await tableNames(db)).not.toContain("broken_side_effect");
    const probe = await sql<{ one: number }>`SELECT 1 AS one`.execute(db);
    expect(probe.rows).toEqual([{ one: 1 }]);
  });

  // TC-00.94
  it("refuses a migration exporting down, naming it", async () => {
    await expect(migrateToLatest(db, WITH_DOWN)).rejects.toThrow(
      /0002-with-down/,
    );
  });

  // TC-00.94
  it("applies no migration at all when one exports down", async () => {
    await migrateToLatest(db, WITH_DOWN).catch(() => undefined);

    const tables = await tableNames(db);
    expect(tables).not.toContain("households");
    expect(tables).not.toContain("with_down");
    expect(await appliedMigrations(db)).toEqual([]);
  });

  // TC-00.15
  it("creates nothing but the tracking tables from the real migrations folder", async () => {
    await migrateToLatest(db, MIGRATIONS_FOLDER);

    expect(await tableNames(db)).toEqual([
      "kysely_migration",
      "kysely_migration_lock",
    ]);
    expect(await appliedMigrations(db)).toEqual([]);
  });
});
