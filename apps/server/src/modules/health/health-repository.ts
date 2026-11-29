import { sql, type Kysely } from "kysely";
import type { Database } from "../../core/db/database.ts";

/** Rejects if the database does not answer a trivial query. */
export async function pingDatabase(db: Kysely<Database>): Promise<void> {
  await sql`SELECT 1`.execute(db);
}
