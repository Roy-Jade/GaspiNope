import type {
  FastifySchemaCompiler,
  FastifySerializerCompiler,
  FastifyTypeProvider,
} from "fastify";
import { z } from "zod";

/**
 * In-house Fastify type provider for Zod (decision 27): handlers receive the
 * schema's output type (after Zod conversions), and must return its input type.
 */
export interface ZodTypeProvider extends FastifyTypeProvider {
  validator: this["schema"] extends z.ZodType
    ? z.output<this["schema"]>
    : unknown;
  serializer: this["schema"] extends z.ZodType
    ? z.input<this["schema"]>
    : unknown;
}

function isZodSchema(value: unknown): value is z.ZodType {
  return value instanceof z.ZodType;
}

function describeIssues(issues: readonly z.core.$ZodIssue[]): string {
  return issues
    .map((issue) => {
      const field = issue.path.map(String).join(".");
      return field === "" ? issue.message : `${field}: ${issue.message}`;
    })
    .join("; ");
}

/** Invalid request input (body, params, query, headers): answered with a 400. */
export class RequestValidationError extends Error {
  override name = "RequestValidationError";
  readonly statusCode = 400;
  readonly issues: readonly z.core.$ZodIssue[];

  constructor(issues: readonly z.core.$ZodIssue[]) {
    super(describeIssues(issues));
    this.issues = issues;
  }
}

/** A handler broke its own response contract: answered with a generic 500. */
export class ResponseValidationError extends Error {
  override name = "ResponseValidationError";
  readonly issues: readonly z.core.$ZodIssue[];

  constructor(issues: readonly z.core.$ZodIssue[]) {
    super(`Response does not match its schema: ${describeIssues(issues)}`);
    this.issues = issues;
  }
}

/**
 * Validates request input with Zod. The parsed value (with Zod conversions,
 * e.g. coerced numbers) replaces the raw input handed to the handler.
 */
export const validatorCompiler: FastifySchemaCompiler<unknown> = ({
  schema,
}) => {
  if (!isZodSchema(schema)) {
    throw new Error("Route schemas must be Zod schemas");
  }
  return (data: unknown) => {
    const result = schema.safeParse(data);
    return result.success
      ? { value: result.data }
      : { error: new RequestValidationError(result.error.issues) };
  };
};

/**
 * Validates every response against its Zod schema before serializing it:
 * a non-conforming response is never sent (unknown keys are stripped).
 */
export const serializerCompiler: FastifySerializerCompiler<unknown> = ({
  schema,
}) => {
  if (!isZodSchema(schema)) {
    throw new Error("Route schemas must be Zod schemas");
  }
  return (data: unknown) => {
    const result = schema.safeParse(data);
    if (!result.success) {
      throw new ResponseValidationError(result.error.issues);
    }
    return JSON.stringify(result.data);
  };
};
