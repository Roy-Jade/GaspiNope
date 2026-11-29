import { z } from "zod";

/**
 * Body of `GET /api/v1/health` when the server and its database answer.
 * Deliberately minimal: no version, uptime or path that could help an attacker.
 */
export const healthResponseSchema = z.object({
  status: z.literal("ok"),
});

/** Body of a successful health response. */
export type HealthResponse = z.infer<typeof healthResponseSchema>;
