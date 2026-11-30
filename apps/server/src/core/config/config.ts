import { z } from "zod";

/** Pino levels accepted by `LOG_LEVEL` (`silent` turns logging off). */
export const LOG_LEVELS = [
  "fatal",
  "error",
  "warn",
  "info",
  "debug",
  "trace",
  "silent",
] as const;

const envSchema = z
  .object({
    HOST: z.string().min(1).default("0.0.0.0"),
    PORT: z
      .string()
      .regex(/^\d+$/, "must be an integer between 1 and 65535")
      .transform(Number)
      .pipe(
        z
          .number()
          .int()
          .min(1, "must be an integer between 1 and 65535")
          .max(65535, "must be an integer between 1 and 65535"),
      )
      .default(3000),
    LOG_LEVEL: z
      .enum(LOG_LEVELS, {
        error: `must be one of: ${LOG_LEVELS.join(", ")}`,
      })
      .default("info"),
    // Mandatory on purpose: where the household's data lives must always be
    // an explicit choice (decision 31).
    DATABASE_PATH: z.string({ error: "is required" }).min(1, "is required"),
    WEB_DIST_PATH: z.string().min(1).default("../web/dist"),
  })
  // Environment names stay in the schema (they appear in error messages);
  // the code only sees camelCase keys.
  .transform((env) => ({
    host: env.HOST,
    port: env.PORT,
    logLevel: env.LOG_LEVEL,
    databasePath: env.DATABASE_PATH,
    webDistPath: env.WEB_DIST_PATH,
  }));

/** Validated server configuration, derived from the schema. */
export type Config = z.output<typeof envSchema>;

/** Invalid environment: the message lists every faulty variable. */
export class ConfigError extends Error {
  override name = "ConfigError";
}

/**
 * Reads and validates the server configuration from environment variables.
 * Pure function: the caller passes `process.env` (or a test object).
 */
export function loadConfig(env: Record<string, string | undefined>): Config {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `  - ${issue.path.join(".")}: ${issue.message}`,
    );
    throw new ConfigError(
      `Invalid configuration (environment variables):\n${problems.join("\n")}`,
    );
  }
  return result.data;
}
