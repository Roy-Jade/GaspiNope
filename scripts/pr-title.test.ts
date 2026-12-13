import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const WORKFLOW = fileURLToPath(
  new URL("../.github/workflows/pr-title.yml", import.meta.url),
);

/**
 * The `pattern='…'` line of the workflow's run step, read as text (validated
 * approach: no YAML parser, no change to the workflow structure).
 */
function readTitlePattern(): string {
  const match = /^\s*pattern='([^']*)'\s*$/m.exec(
    readFileSync(WORKFLOW, "utf8"),
  );
  if (match?.[1] === undefined) {
    throw new Error(`No pattern='…' line found in ${WORKFLOW}`);
  }
  return match[1];
}

/** Evaluates the title with bash, the way the workflow does. */
function isAccepted(title: string): boolean {
  const result = spawnSync("bash", ["-c", '[[ "$TITLE" =~ $PATTERN ]]'], {
    env: {
      PATH: process.env.PATH ?? "",
      TITLE: title,
      PATTERN: readTitlePattern(),
    },
    encoding: "utf8",
  });
  if (result.status !== 0 && result.status !== 1) {
    throw new Error(`bash failed (${String(result.status)}): ${result.stderr}`);
  }
  return result.status === 0;
}

describe("pull request title check", () => {
  // TC-00.96
  it("accepts a one-character description", () => {
    expect(isAccepted("fix: a")).toBe(true);
  });

  // TC-00.97
  it("accepts a title longer than 72 characters", () => {
    const title =
      "build(deps): bump the minor-and-patch group across 1 directory with 12 updates";
    expect(title.length).toBeGreaterThan(72);

    expect(isAccepted(title)).toBe(true);
  });

  // TC-00.98
  it.each(["mise à jour", "fix: a."])("rejects %j", (title) => {
    expect(isAccepted(title)).toBe(false);
  });
});
