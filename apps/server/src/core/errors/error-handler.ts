import type {
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
  FastifyServerOptions,
} from "fastify";
import { RequestValidationError } from "../http/zod-type-provider.ts";
import { AppError, createProblem, sendProblem } from "./problem.ts";

interface ClientError {
  statusCode: number;
  code: string | undefined;
  message: string;
}

/**
 * Any error carrying a 4xx status is the client's fault: Fastify's own
 * errors (malformed JSON, body too large…), but also those of dependencies
 * such as @fastify/send (412, 416), which have no `FST_` code.
 */
function asClientError(error: unknown): ClientError | undefined {
  if (!(error instanceof Error) || !("statusCode" in error)) {
    return undefined;
  }
  const { statusCode } = error;
  if (typeof statusCode !== "number" || statusCode < 400 || statusCode > 499) {
    return undefined;
  }
  const code =
    "code" in error && typeof error.code === "string" ? error.code : undefined;
  return { statusCode, code, message: error.message };
}

/**
 * Only Fastify's own messages are written for clients; any other error
 * message may carry internal data and is never sent.
 */
function isFrameworkError(error: ClientError): boolean {
  return error.code?.startsWith("FST_") ?? false;
}

/**
 * @fastify/static refuses non-canonical paths ("..", "//") with a 403:
 * answered as a plain 404 so that probing outside the served folder learns
 * nothing about what exists there.
 */
const STATIC_FORBIDDEN_PATH = "FST_STATIC_FORBIDDEN_PATH";

function handleClientError(
  error: ClientError,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  // A warning, without stack trace: client mistakes must not flood the
  // error logs and hide real failures.
  request.log.warn(
    { statusCode: error.statusCode, code: error.code },
    `Client error: ${error.message}`,
  );
  if (error.code === STATIC_FORBIDDEN_PATH || error.statusCode === 404) {
    return sendProblem(reply, createProblem("NOT_FOUND", 404));
  }
  // A single code for any invalid input, malformed JSON included (TC-00.21).
  return sendProblem(
    reply,
    createProblem(
      "VALIDATION_ERROR",
      error.statusCode,
      isFrameworkError(error) ? error.message : undefined,
    ),
  );
}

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
    request.log.warn(`Invalid request: ${error.message}`);
    return sendProblem(
      reply,
      createProblem("VALIDATION_ERROR", 400, error.message),
    );
  }

  const clientError = asClientError(error);
  if (clientError !== undefined) {
    return handleClientError(clientError, request, reply);
  }

  // Unexpected failure: full details in the logs only, generic answer.
  request.log.error({ err: error }, "Unhandled error");
  return sendProblem(reply, createProblem("INTERNAL_ERROR", 500));
}

/**
 * Errors raised by Fastify before routing (malformed URL encoding…) bypass
 * the error handler: they get the same Problem Details answer, without
 * echoing the offending URL.
 */
export const frameworkErrors: NonNullable<
  FastifyServerOptions["frameworkErrors"]
> = (error, request, reply) => {
  const clientError = asClientError(error);
  if (clientError === undefined) {
    request.log.error({ err: error }, "Framework error");
    sendProblem(reply, createProblem("INTERNAL_ERROR", 500));
    return;
  }
  request.log.warn(
    { statusCode: clientError.statusCode, code: clientError.code },
    "Client error before routing",
  );
  sendProblem(reply, createProblem("VALIDATION_ERROR", clientError.statusCode));
};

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
