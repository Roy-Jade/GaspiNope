import type { ErrorCode, ProblemDetails } from "@gaspinope/shared";
import type { FastifyReply } from "fastify";

const PROBLEM_TYPE_BASE = "https://gaspinope.local/problems/";

const TITLES: Record<ErrorCode, string> = {
  NOT_FOUND: "Not found",
  VALIDATION_ERROR: "Invalid request",
  INTERNAL_ERROR: "Internal server error",
  DATABASE_UNAVAILABLE: "Database unavailable",
};

/** Builds a Problem Details body (RFC 9457) for a business error code. */
export function createProblem(
  code: ErrorCode,
  status: number,
  detail?: string,
): ProblemDetails {
  return {
    type: `${PROBLEM_TYPE_BASE}${code.toLowerCase().replaceAll("_", "-")}`,
    title: TITLES[code],
    status,
    ...(detail === undefined ? {} : { detail }),
    code,
  };
}

/**
 * Sends a Problem Details response. The body is serialized here so that no
 * route response schema ever applies to an error body.
 */
export function sendProblem(
  reply: FastifyReply,
  problem: ProblemDetails,
): FastifyReply {
  return reply
    .code(problem.status)
    .type("application/problem+json; charset=utf-8")
    .send(JSON.stringify(problem));
}

/**
 * Expected business failure, turned into a Problem Details response by the
 * error handler. `detail` is sent to the client: never put internal data in it.
 */
export class AppError extends Error {
  override name = "AppError";
  readonly code: ErrorCode;
  readonly status: number;
  readonly detail: string | undefined;

  constructor(
    code: ErrorCode,
    status: number,
    options: { detail?: string; cause?: unknown } = {},
  ) {
    super(options.detail ?? TITLES[code], { cause: options.cause });
    this.code = code;
    this.status = status;
    this.detail = options.detail;
  }
}
