import { sql, type Kysely } from "kysely";

// A valid statement followed by an invalid one: the first must be rolled back.
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("broken_side_effect")
    .addColumn("id", "integer", (column) => column.primaryKey())
    .execute();
  await sql`THIS IS NOT SQL`.execute(db);
}
