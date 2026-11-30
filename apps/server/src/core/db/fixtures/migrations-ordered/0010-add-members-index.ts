import type { Kysely } from "kysely";

// Depends on 0002: fails if applied before it (proves 0002 runs before 0010).
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createIndex("members_household_id_index")
    .on("members")
    .column("household_id")
    .execute();
}
