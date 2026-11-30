import Fastify, {
  type FastifyInstance,
  type FastifyServerOptions,
} from "fastify";
import type { Kysely } from "kysely";
import type { Database } from "./core/db/database.ts";
import {
  frameworkErrors,
  registerErrorHandler,
} from "./core/errors/error-handler.ts";
import { registerWebApp } from "./core/http/web-app.ts";
import {
  serializerCompiler,
  validatorCompiler,
} from "./core/http/zod-type-provider.ts";
import { registerHealthRoutes } from "./modules/health/health-routes.ts";

/** Every API route lives under this prefix (api.md). */
export const API_V1_PREFIX = "/api/v1";

export interface AppOptions {
  /** Open database; the caller owns it and closes it. */
  db: Kysely<Database>;
  /** Folder of the front build served next to the API. */
  webDistPath: string;
  logger: FastifyServerOptions["logger"];
}

/**
 * Builds the Fastify application without listening: tests use `inject()`,
 * `startServer()` listens. Routes can still be added to the returned instance.
 */
export async function buildApp(options: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger: options.logger, frameworkErrors });

  // Set on the root instance before any route so that every route,
  // including those of plugins, uses Zod and Problem Details.
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  registerErrorHandler(app);

  await app.register(
    (api) => {
      registerHealthRoutes(api, options.db);
      return Promise.resolve();
    },
    { prefix: API_V1_PREFIX },
  );

  await registerWebApp(app, options.webDistPath);

  return app;
}
