import type { Kysely } from "kysely";

// Valid on its own, but exports a down function: migrations are
// forward-only, so the whole run must be refused (TC-00.94, TC-00.95).
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("with_down")
    .addColumn("id", "integer", (column) => column.primaryKey())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable("with_down").execute();
}
