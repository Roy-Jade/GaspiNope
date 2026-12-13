import type { Kysely } from "kysely";

// Depends on 0001: fails if applied before it.
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("members")
    .addColumn("id", "integer", (column) => column.primaryKey())
    .addColumn("household_id", "integer", (column) =>
      column.notNull().references("households.id"),
    )
    .execute();
}
