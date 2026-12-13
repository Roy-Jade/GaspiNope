import { z } from "zod";

/**
 * Stable business error codes carried by every Problem Details response.
 * The web app translates these codes into French messages; it never shows
 * `title` or `detail` as they are.
 */
export const errorCodeSchema = z.enum([
  /** No resource or route at this path. */
  "NOT_FOUND",
  /** The request input (body, params, query) is invalid or malformed. */
  "VALIDATION_ERROR",
  /** Unexpected server failure; details are only in the server logs. */
  "INTERNAL_ERROR",
  /** The database does not answer. */
  "DATABASE_UNAVAILABLE",
]);

/** One of the stable business error codes. */
export type ErrorCode = z.infer<typeof errorCodeSchema>;

/**
 * Error response body (RFC 9457 "Problem Details"), sent with the
 * `application/problem+json` content type, plus the business `code`.
 */
export const problemDetailsSchema = z.object({
  /** URI identifying the problem type. */
  type: z.string().min(1),
  /** Short, human-readable summary (English, never displayed as is). */
  title: z.string().min(1),
  /** HTTP status code of the response. */
  status: z.number().int().min(400).max(599),
  /** Human-readable explanation of this occurrence (English, never displayed as is). */
  detail: z.string().optional(),
  /** URI of this specific occurrence. */
  instance: z.string().optional(),
  code: errorCodeSchema,
});

/** Error response body. */
export type ProblemDetails = z.infer<typeof problemDetailsSchema>;
