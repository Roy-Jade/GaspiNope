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
// Closed bypasses: names starting with a dot are matched like any other
// name; index flags that make git ignore working-tree changes
// (skip-worktree, assume-unchanged) fail the check on protected files;
// untracked files are only hidden by the repository's own .gitignore files,
// never by .git/info/exclude or a global core.excludesFile (both invisible
// to a reviewer); git replace objects are disabled for every git call; the
// content of protected files is compared to the reference without git
// filters (a local "clean" filter could make git see the reference content).
//
// Threat model (decision after review pass 2): an agent drifting from its
// rules, not an attacker expert in git. The CI, which runs the committed
// tests on a fresh clone, is the second line of defence.
//
// Exit codes: 0 = no protected file changed, 1 = protected files changed,
// 2 = usage error or unknown reference.

import { spawnSync } from "node:child_process";
import { lstatSync } from "node:fs";
import { join, matchesGlob, posix } from "node:path";

const PROTECTED_FILES_LIST = ".protected-files";

/** Basename of the ignore files of the repository. */
const GITIGNORE = ".gitignore";

/** Not protected, but worth a reviewer's look when they change (decision 39). */
const SENSITIVE_PATTERNS = [
  "**/eslint.config.*",
  "**/tsconfig*.json",
  "**/package.json",
  "pnpm-workspace.yaml",
  ".github/**",
  // Ambient declarations can silence type errors.
  "types/**",
  // Can exclude files from the formatting check.
  ".prettierignore",
  "**/prettier.config.*",
  // Package manager settings (scripts, registries, release age…).
  "**/.npmrc",
];

/**
 * Replaces the leading dot of every path segment: `path.matchesGlob` never
 * lets `*` or `**` match a segment starting with a dot (no `dot` option).
 * Applied to both the path and the pattern, a literal `.protected-files`
 * still matches itself, while `**\/fixtures/**` now matches `fixtures/.x.ts`.
 * A private-use character: not expected in any real path or pattern.
 */
const DOT_PLACEHOLDER = "\uE000";

function neutralizeLeadingDots(value: string): string {
  return value
    .split("/")
    .map((segment) =>
      segment.startsWith(".") && segment !== "." && segment !== ".."
        ? `${DOT_PLACEHOLDER}${segment.slice(1)}`
        : segment,
    )
    .join("/");
}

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

interface GitResult {
  ok: boolean;
  stdout: string;
  stderr: string;
}

/**
 * Environment of every git call. Replace objects (`git replace`) would let
 * a local, unreviewed object stand in for the reference commit, one of its
 * blobs or its `.protected-files`.
 */
const GIT_ENV: NodeJS.ProcessEnv = {
  ...process.env,
  GIT_NO_REPLACE_OBJECTS: "1",
};

/** Runs git; a non-zero exit is returned, not thrown (see `git()`). */
function tryGit(
  args: readonly string[],
  cwd?: string,
  input?: string,
): GitResult {
  const result = spawnSync("git", args, {
    cwd,
    input,
    encoding: "utf8",
    env: GIT_ENV,
    // Large repositories: `ls-files` / `ls-tree` output can exceed 1 MiB.
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.error !== undefined) {
    throw result.error;
  }
  return {
    ok: result.status === 0,
    stdout: result.stdout,
    stderr: result.stderr,
  };
}

/** Runs git and returns its output; any failure is an error. */
function git(args: readonly string[], cwd?: string): string {
  const result = tryGit(args, cwd);
  if (!result.ok) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
  }
  return result.stdout;
}

/** Splits NUL-separated git output (paths are never quoted with -z). */
function splitNul(output: string): string[] {
  return output.split("\0").filter((field) => field !== "");
}

function resolveCommit(ref: string, root: string): string {
  const result = tryGit(
    ["rev-parse", "--verify", "--quiet", "--end-of-options", `${ref}^{commit}`],
    root,
  );
  if (!result.ok) {
    throw new UsageError(`Reference not found: ${ref}`);
  }
  return result.stdout.trim();
}

function readPatterns(commit: string, root: string): string[] {
  const result = tryGit(["show", `${commit}:${PROTECTED_FILES_LIST}`], root);
  if (!result.ok) {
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

  // Only the repository's .gitignore files apply (not --exclude-standard,
  // which would also honour .git/info/exclude and core.excludesFile).
  const untracked = splitNul(
    git(
      ["ls-files", "--others", "--exclude-per-directory=.gitignore", "-z"],
      root,
    ),
  );
  // New .gitignore files are listed with no exclusion at all: one could
  // otherwise ignore itself (a nested .gitignore containing ".gitignore").
  // Those inside a folder ignored by the repository (tool caches under
  // node_modules/…) are left out, like any other file there.
  const untrackedGitignores = withoutIgnoredFolders(
    splitNul(
      git(["ls-files", "--others", "-z", "--", `:(glob)**/${GITIGNORE}`], root),
    ),
    root,
  );
  for (const path of new Set([...untracked, ...untrackedGitignores])) {
    changes.push({ status: "added", path });
  }

  return changes.sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * Keeps the files whose folder is not ignored by the repository's .gitignore
 * files. `git check-ignore` also applies .git/info/exclude and the global
 * excludes file: the latter is switched off, and a match whose source is not
 * a .gitignore of the working tree (i.e. .git/info/exclude) does not count.
 * The folder is checked without a trailing slash, so that its own
 * .gitignore (which could ignore everything, itself included) does not
 * apply to it; parent folders' rules do.
 */
function withoutIgnoredFolders(
  paths: readonly string[],
  root: string,
): string[] {
  const folders = [
    ...new Set(
      paths.map((path) => posix.dirname(path)).filter((dir) => dir !== "."),
    ),
  ];
  if (folders.length === 0) {
    return [...paths];
  }
  const result = tryGit(
    [
      "-c",
      "core.excludesFile=/dev/null",
      "check-ignore",
      "--no-index",
      "--verbose",
      "--non-matching",
      "--stdin",
      "-z",
    ],
    root,
    folders.map((folder) => `${folder}\0`).join(""),
  );
  // Exit code 1 only means "nothing ignored"; anything else is an error.
  if (!result.ok && result.stdout === "") {
    if (result.stderr.trim() !== "") {
      throw new Error(`git check-ignore failed: ${result.stderr.trim()}`);
    }
    return [...paths];
  }
  // Records of four NUL-terminated fields: source, line, pattern, path.
  const fields = result.stdout.split("\0");
  const ignoredFolders = new Set<string>();
  for (let index = 0; index + 3 < fields.length; index += 4) {
    const source = fields[index] ?? "";
    const pattern = fields[index + 2] ?? "";
    const folder = fields[index + 3] ?? "";
    const fromRepositoryGitignore =
      (source === GITIGNORE || source.endsWith(`/${GITIGNORE}`)) &&
      !source.startsWith(".git/") &&
      !posix.isAbsolute(source);
    if (fromRepositoryGitignore && !pattern.startsWith("!")) {
      ignoredFolders.add(folder);
    }
  }
  return paths.filter((path) => !ignoredFolders.has(posix.dirname(path)));
}

/**
 * Protected files of the reference whose working-tree content differs, read
 * without git filters (`hash-object --no-filters`): attributes and filters
 * configured locally cannot make a weakened file look unchanged.
 */
function listContentChanges(
  commit: string,
  root: string,
  patterns: readonly string[],
): Change[] {
  const referenceBlobs = new Map<string, string>();
  for (const entry of splitNul(git(["ls-tree", "-r", "-z", commit], root))) {
    // "<mode> <type> <hash>\t<path>"; only regular files are compared
    // (symlinks and submodules are covered by `git diff`).
    const tab = entry.indexOf("\t");
    const [mode, type, hash] = entry.slice(0, tab).split(" ");
    const path = entry.slice(tab + 1);
    if (
      type === "blob" &&
      (mode === "100644" || mode === "100755") &&
      hash !== undefined &&
      matchesAny(path, patterns)
    ) {
      referenceBlobs.set(path, hash);
    }
  }

  const present = [...referenceBlobs.keys()].filter((path) => {
    try {
      return lstatSync(join(root, path)).isFile();
    } catch {
      // Missing: reported as deleted by `git diff`.
      return false;
    }
  });

  const changes: Change[] = [];
  const BATCH = 500;
  for (let start = 0; start < present.length; start += BATCH) {
    const batch = present.slice(start, start + BATCH);
    const hashes = git(["hash-object", "--no-filters", "--", ...batch], root)
      .split("\n")
      .filter((line) => line !== "");
    batch.forEach((path, position) => {
      if (hashes[position] !== referenceBlobs.get(path)) {
        changes.push({ status: "modified", path });
      }
    });
  }
  return changes;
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
  const neutralPath = neutralizeLeadingDots(path);
  return patterns.some((pattern) =>
    matchesGlob(neutralPath, neutralizeLeadingDots(pattern)),
  );
}

interface FlaggedFile {
  path: string;
  flags: string[];
}

/**
 * Tracked files whose index flags make git ignore their working-tree
 * changes: `git diff` would then report a modified test as unchanged.
 */
function listFlaggedFiles(root: string): FlaggedFile[] {
  const flagged: FlaggedFile[] = [];
  for (const entry of splitNul(git(["ls-files", "-v", "-z"], root))) {
    // "<tag> <path>": "S" = skip-worktree, lowercase tag = assume-unchanged.
    const tag = entry.charAt(0);
    const path = entry.slice(2);
    const flags: string[] = [];
    if (tag.toUpperCase() === "S") {
      flags.push("skip-worktree");
    }
    if (tag !== tag.toUpperCase()) {
      flags.push("assume-unchanged");
    }
    if (flags.length > 0) {
      flagged.push({ path, flags });
    }
  }
  return flagged;
}

function formatFlagged(files: readonly FlaggedFile[]): string {
  return files
    .map((file) => `  flagged  ${file.path} (${file.flags.join(", ")})`)
    .join("\n");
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
  // Patterns come only from the reference's .protected-files (single source).
  const patterns = readPatterns(commit, root);
  const changes = listChanges(commit, root);
  const reported = new Set(changes.map((change) => change.path));
  for (const change of listContentChanges(commit, root, patterns)) {
    if (!reported.has(change.path)) {
      changes.push(change);
    }
  }
  changes.sort((a, b) => a.path.localeCompare(b.path));
  const flaggedProtected = listFlaggedFiles(root).filter((file) =>
    matchesAny(file.path, patterns),
  );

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

  if (flaggedProtected.length > 0) {
    console.error(
      `Protected files flagged so that git ignores their changes (clear with git update-index --no-skip-worktree / --no-assume-unchanged):\n${formatFlagged(flaggedProtected)}`,
    );
  }

  if (protectedChanges.length > 0) {
    console.error(
      `Protected files changed since ${ref}:\n${formatChanges(protectedChanges)}`,
    );
  }

  if (protectedChanges.length > 0 || flaggedProtected.length > 0) {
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
