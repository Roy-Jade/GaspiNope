import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { RequestValidationError } from "../http/zod-type-provider.ts";
import { AppError, createProblem, sendProblem } from "./problem.ts";

interface FrameworkClientError {
  statusCode: number;
  code: string;
  message: string;
}

/**
 * Client errors raised by Fastify itself or its official plugins (malformed
 * JSON, unsupported media type, body too large…): their messages are written
 * for clients and never carry internal data.
 */
function isFrameworkClientError(error: unknown): error is FrameworkClientError {
  if (
    !(error instanceof Error) ||
    !("statusCode" in error) ||
    !("code" in error)
  ) {
    return false;
  }
  const { statusCode, code } = error;
  return (
    typeof statusCode === "number" &&
    statusCode >= 400 &&
    statusCode < 500 &&
    typeof code === "string" &&
    code.startsWith("FST_")
  );
}

/**
 * @fastify/static refuses non-canonical paths ("..", "//") with a 403:
 * answered as a plain 404 so that probing outside the served folder learns
 * nothing about what exists there.
 */
const STATIC_FORBIDDEN_PATH = "FST_STATIC_FORBIDDEN_PATH";

function handleError(
  error: unknown,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  if (error instanceof AppError) {
    if (error.status >= 500) {
      request.log.error({ err: error }, error.message);
    }
    return sendProblem(
      reply,
      createProblem(error.code, error.status, error.detail),
    );
  }

  if (error instanceof RequestValidationError) {
    return sendProblem(
      reply,
      createProblem("VALIDATION_ERROR", 400, error.message),
    );
  }

  if (isFrameworkClientError(error)) {
    if (error.code === STATIC_FORBIDDEN_PATH || error.statusCode === 404) {
      return sendProblem(reply, createProblem("NOT_FOUND", 404));
    }
    // A single code for any invalid input, malformed JSON included (TC-00.21).
    return sendProblem(
      reply,
      createProblem("VALIDATION_ERROR", error.statusCode, error.message),
    );
  }

  // Unexpected failure: full details in the logs only, generic answer.
  request.log.error({ err: error }, "Unhandled error");
  return sendProblem(reply, createProblem("INTERNAL_ERROR", 500));
}

/** Problem Details answer for a request matching no route. */
export function sendNotFound(reply: FastifyReply): FastifyReply {
  return sendProblem(reply, createProblem("NOT_FOUND", 404));
}

/**
 * Turns every error into a Problem Details response (RFC 9457).
 * Registered on the root instance so that it covers every route.
 */
export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler(handleError);
}
