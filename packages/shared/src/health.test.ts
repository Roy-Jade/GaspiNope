import { describe, expect, it } from "vitest";
import { healthResponseSchema } from "./index.ts";

describe("healthResponseSchema", () => {
  // TC-00.26
  it("accepts the ok health response", () => {
    expect(healthResponseSchema.safeParse({ status: "ok" }).success).toBe(true);
  });

  // TC-00.26
  it.each([
    ["an empty object", {}],
    ["an unknown status", { status: "ko" }],
    ["a bare string", "ok"],
  ])("rejects %s", (_label, value) => {
    expect(healthResponseSchema.safeParse(value).success).toBe(false);
  });
});
