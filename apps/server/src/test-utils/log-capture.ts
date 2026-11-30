import { Writable } from "node:stream";

export interface LogCapture {
  /** Stream to hand to pino / Fastify (`logger: { level, stream }`). */
  stream: Writable;
  /** Raw log lines written so far. */
  lines: () => string[];
  /** Log lines parsed as JSON objects (non-JSON lines are skipped). */
  entries: () => Record<string, unknown>[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function createLogCapture(): LogCapture {
  const chunks: string[] = [];
  const stream = new Writable({
    write(chunk: Buffer | string, _encoding, callback) {
      chunks.push(typeof chunk === "string" ? chunk : chunk.toString("utf8"));
      callback();
    },
  });

  const lines = (): string[] =>
    chunks
      .join("")
      .split("\n")
      .filter((line) => line.trim() !== "");

  const entries = (): Record<string, unknown>[] =>
    lines().flatMap((line) => {
      try {
        const parsed: unknown = JSON.parse(line);
        return isRecord(parsed) ? [parsed] : [];
      } catch {
        return [];
      }
    });

  return { stream, lines, entries };
}
