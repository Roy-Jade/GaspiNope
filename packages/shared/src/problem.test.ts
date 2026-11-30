import { describe, expect, it } from "vitest";
import { errorCodeSchema, problemDetailsSchema } from "./index.ts";

const BASE_CODES = [
  "NOT_FOUND",
  "VALIDATION_ERROR",
  "INTERNAL_ERROR",
  "DATABASE_UNAVAILABLE",
] as const;

describe("error codes", () => {
  // TC-00.25
  it("lists the base error codes", () => {
    expect(errorCodeSchema.options).toEqual(
      expect.arrayContaining([...BASE_CODES]),
    );
  });
});

describe("problemDetailsSchema", () => {
  // TC-00.25
  it.each(BASE_CODES)("accepts a problem carrying the %s code", (code) => {
    const problem = {
      type: "about:blank",
      title: "Problem",
      status: 400,
      code,
    };

    expect(problemDetailsSchema.safeParse(problem).success).toBe(true);
  });

  // TC-00.25
  it("rejects a problem with an unknown code", () => {
    const problem = {
      type: "about:blank",
      title: "Problem",
      status: 400,
      code: "NOPE",
    };

    expect(problemDetailsSchema.safeParse(problem).success).toBe(false);
  });

  // TC-00.25
  it("rejects a problem without type, title or status", () => {
    expect(problemDetailsSchema.safeParse({ code: "NOT_FOUND" }).success).toBe(
      false,
    );
  });
});
