// Test-integrity check (decisions 36, 37, 39).
//
// Usage: pnpm check:tests <ref>
//
// Compares the working tree (committed, staged, unstaged and untracked
// changes) with <ref>, the commit of the validated red tests, and fails if
// any protected file differs. The protected patterns are read from
// `.protected-files` *as of <ref>*: removing a pattern in the working tree
// cannot hide a change.
//
// Exit codes: 0 = no protected file changed, 1 = protected files changed,
// 2 = usage error or unknown reference.

import { spawnSync } from "node:child_process";
import { matchesGlob } from "node:path";

const PROTECTED_FILES_LIST = ".protected-files";

/** Not protected, but worth a reviewer's look when they change (decision 39). */
const SENSITIVE_PATTERNS = [
  "**/eslint.config.*",
  "**/tsconfig*.json",
  "**/package.json",
  "pnpm-workspace.yaml",
  ".github/**",
];

const EXIT_OK = 0;
const EXIT_PROTECTED_CHANGED = 1;
const EXIT_USAGE = 2;

type ChangeStatus = "modified" | "added" | "deleted";

interface Change {
  status: ChangeStatus;
  path: string;
  /** For a rename: the other side (old path of an addition, new path of a deletion). */
  renamedWith?: string;
}

class UsageError extends Error {
  override name = "UsageError";
}

function git(args: string[], cwd?: string): string {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (result.error !== undefined) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
  }
  return result.stdout;
}

/** Splits NUL-separated git output (paths are never quoted with -z). */
function splitNul(output: string): string[] {
  return output.split("\0").filter((field) => field !== "");
}

function resolveCommit(ref: string, root: string): string {
  const result = spawnSync(
    "git",
    ["rev-parse", "--verify", "--quiet", "--end-of-options", `${ref}^{commit}`],
    { cwd: root, encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new UsageError(`Reference not found: ${ref}`);
  }
  return result.stdout.trim();
}

function readPatterns(commit: string, root: string): string[] {
  const result = spawnSync(
    "git",
    ["show", `${commit}:${PROTECTED_FILES_LIST}`],
    { cwd: root, encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new UsageError(
      `${PROTECTED_FILES_LIST} not found in the reference ${commit}`,
    );
  }
  return result.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));
}

function toStatus(letter: string): ChangeStatus {
  switch (letter) {
    case "A":
      return "added";
    case "D":
      return "deleted";
    default:
      // M (content), T (type change, e.g. file replaced by a symlink).
      return "modified";
  }
}

/** Every path that differs between `commit` and the working tree. */
function listChanges(commit: string, root: string): Change[] {
  // Renames are detected so that both sides can be reported together, each
  // as a deletion plus an addition.
  const fields = splitNul(
    git(["diff", "--name-status", "--find-renames", "-z", commit, "--"], root),
  );
  const changes: Change[] = [];
  let index = 0;
  while (index < fields.length) {
    const letter = (fields[index] ?? "").charAt(0);
    if (letter === "R" || letter === "C") {
      const from = fields[index + 1] ?? "";
      const to = fields[index + 2] ?? "";
      if (letter === "R") {
        changes.push({ status: "deleted", path: from, renamedWith: to });
      }
      changes.push({ status: "added", path: to, renamedWith: from });
      index += 3;
    } else {
      changes.push({ status: toStatus(letter), path: fields[index + 1] ?? "" });
      index += 2;
    }
  }

  const untracked = splitNul(
    git(["ls-files", "--others", "--exclude-standard", "-z"], root),
  );
  for (const path of untracked) {
    changes.push({ status: "added", path });
  }

  return changes.sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * A change is protected if its path matches, or if it is one side of a
 * rename whose other side matches (moving a test away must be visible).
 */
function isProtected(change: Change, patterns: readonly string[]): boolean {
  return (
    matchesAny(change.path, patterns) ||
    (change.renamedWith !== undefined &&
      matchesAny(change.renamedWith, patterns))
  );
}

function matchesAny(path: string, patterns: readonly string[]): boolean {
  return patterns.some((pattern) => matchesGlob(path, pattern));
}

function formatChanges(changes: readonly Change[]): string {
  return changes
    .map((change) => `  ${change.status.padEnd(8)} ${change.path}`)
    .join("\n");
}

function run(args: readonly string[]): number {
  const [ref, ...extra] = args;
  if (ref === undefined || ref === "" || extra.length > 0) {
    throw new UsageError(
      "Usage: pnpm check:tests <ref>  (<ref> = commit of the red tests)",
    );
  }

  const root = git(["rev-parse", "--show-toplevel"]).trim();
  const commit = resolveCommit(ref, root);
  const patterns = readPatterns(commit, root);
  const changes = listChanges(commit, root);

  const protectedChanges = changes.filter((change) =>
    isProtected(change, patterns),
  );
  const sensitiveChanges = changes.filter(
    (change) =>
      !isProtected(change, patterns) &&
      matchesAny(change.path, SENSITIVE_PATTERNS),
  );

  if (sensitiveChanges.length > 0) {
    console.warn(
      `Warning: sensitive configuration files changed since ${ref}, to be examined by the reviewer:\n${formatChanges(sensitiveChanges)}`,
    );
  }

  if (protectedChanges.length > 0) {
    console.error(
      `Protected files changed since ${ref}:\n${formatChanges(protectedChanges)}`,
    );
    return EXIT_PROTECTED_CHANGED;
  }

  console.log(`OK: no protected file changed since ${ref}.`);
  return EXIT_OK;
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (error) {
  if (error instanceof UsageError) {
    console.error(error.message);
    process.exitCode = EXIT_USAGE;
  } else {
    console.error(error instanceof Error ? error.message : String(error));
    // Any failure (git missing, not a repository…) must never pass as a success.
    process.exitCode = EXIT_USAGE;
  }
}
