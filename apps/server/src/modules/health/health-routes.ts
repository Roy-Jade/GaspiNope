import { healthResponseSchema } from "@gaspinope/shared";
import type { FastifyInstance } from "fastify";
import type { Kysely } from "kysely";
import type { Database } from "../../core/db/database.ts";
import { AppError } from "../../core/errors/problem.ts";
import type { ZodTypeProvider } from "../../core/http/zod-type-provider.ts";
import { pingDatabase } from "./health-repository.ts";

/**
 * `GET /health` (under the API prefix): the server answers and its database
 * too. Also meant for the Docker HEALTHCHECK.
 */
export function registerHealthRoutes(
  app: FastifyInstance,
  db: Kysely<Database>,
): void {
  app
    .withTypeProvider<ZodTypeProvider>()
    .get(
      "/health",
      { schema: { response: { 200: healthResponseSchema } } },
      async () => {
        try {
          await pingDatabase(db);
        } catch (error) {
          // The cause (SQLite message, file path) only goes to the logs.
          throw new AppError("DATABASE_UNAVAILABLE", 503, { cause: error });
        }
        return { status: "ok" as const };
      },
    );
}
