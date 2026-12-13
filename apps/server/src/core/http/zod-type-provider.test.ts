import { problemDetailsSchema } from "@gaspinope/shared";
import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import type { Kysely } from "kysely";
import type { Database } from "../db/database.ts";
import { createTestApp } from "../../test-utils/test-app.ts";
import type { ZodTypeProvider } from "./zod-type-provider.ts";

const ECHO_URL = "/api/v1/__test/echo";
const BAD_RESPONSE_URL = "/api/v1/__test/bad-response";

const echoBodySchema = z.object({
  quantity: z.coerce.number().int().positive(),
});
const echoResponseSchema = z.object({ quantity: z.number(), type: z.string() });

function registerFixtureRoutes(app: FastifyInstance): void {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  typed.post(
    ECHO_URL,
    { schema: { body: echoBodySchema, response: { 200: echoResponseSchema } } },
    (request) => ({
      quantity: request.body.quantity,
      type: typeof request.body.quantity,
    }),
  );
  typed.get(
    BAD_RESPONSE_URL,
    { schema: { response: { 200: z.object({ count: z.number() }) } } },
    // The handler breaks its own response contract on purpose.
    () => JSON.parse('{ "count": "three" }') as { count: number },
  );
}

describe("Zod validation adapter", () => {
  let app: FastifyInstance;
  let db: Kysely<Database>;

  beforeEach(async () => {
    ({ app, db } = await createTestApp());
    registerFixtureRoutes(app);
  });

  afterEach(async () => {
    await app.close();
    await db.destroy();
  });

  // TC-00.20, TC-00.25
  it("answers 400 VALIDATION_ERROR naming the invalid field", async () => {
    const response = await app.inject({
      method: "POST",
      url: ECHO_URL,
      payload: { quantity: "not a number" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.headers["content-type"]).toMatch(
      /^application\/problem\+json/,
    );
    const body = response.json<{ detail?: unknown }>();
    expect(body).toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
    expect(problemDetailsSchema.safeParse(body).success).toBe(true);
    expect(String(body.detail)).toContain("quantity");
  });

  // TC-00.21, TC-00.25
  it("answers 400 VALIDATION_ERROR on malformed JSON", async () => {
    const response = await app.inject({
      method: "POST",
      url: ECHO_URL,
      headers: { "content-type": "application/json" },
      payload: '{ "quantity": ',
    });

    expect(response.statusCode).toBe(400);
    expect(response.headers["content-type"]).toMatch(
      /^application\/problem\+json/,
    );
    const body = response.json<unknown>();
    expect(body).toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
    expect(problemDetailsSchema.safeParse(body).success).toBe(true);
  });

  // TC-00.22
  it("hands the parsed and converted data to the handler", async () => {
    const response = await app.inject({
      method: "POST",
      url: ECHO_URL,
      payload: { quantity: "3" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json<unknown>()).toStrictEqual({
      quantity: 3,
      type: "number",
    });
  });

  // TC-00.23, TC-00.25
  it("answers 500 INTERNAL_ERROR instead of sending a non-conforming response", async () => {
    const response = await app.inject({ method: "GET", url: BAD_RESPONSE_URL });

    expect(response.statusCode).toBe(500);
    expect(response.headers["content-type"]).toMatch(
      /^application\/problem\+json/,
    );
    const body = response.json<unknown>();
    expect(body).toMatchObject({ status: 500, code: "INTERNAL_ERROR" });
    expect(problemDetailsSchema.safeParse(body).success).toBe(true);
    expect(response.body).not.toContain("three");
  });
});
