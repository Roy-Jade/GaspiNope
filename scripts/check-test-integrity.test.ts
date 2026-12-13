import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createGitSandbox,
  readProtectedFilesFixture,
  statusLine,
  type GitSandbox,
} from "./test-utils/git-sandbox.ts";

describe("check-test-integrity", () => {
  let sandbox: GitSandbox;

  beforeEach(async () => {
    sandbox = await createGitSandbox();
  });

  afterEach(async () => {
    await sandbox.cleanup();
  });

  // TC-00.45
  it("succeeds when nothing changed since the reference", () => {
    const result = sandbox.check();

    expect(result.code).toBe(0);
    expect(result.output).toMatch(/no protected file changed/i);
  });

  // TC-00.46
  it("succeeds when only unprotected files changed", async () => {
    await sandbox.write("src/app.ts", "export const app = 2;\n");

    const result = sandbox.check();

    expect(result.code).toBe(0);
  });

  // TC-00.47
  it.each(["unstaged", "staged", "committed"] as const)(
    "fails on a %s modification of a protected file",
    async (stage) => {
      await sandbox.write("src/app.test.ts", "// weakened test\n");
      if (stage === "staged") {
        sandbox.git("add", "src/app.test.ts");
      }
      if (stage === "committed") {
        sandbox.commitAll("weaken test");
      }

      const result = sandbox.check();

      expect(result.code).toBe(1);
      expect(result.output).toMatch(statusLine("modified", "src/app.test.ts"));
    },
  );

  // TC-00.48
  it.each(["staged", "committed"] as const)(
    "fails on a %s new protected file",
    async (stage) => {
      await sandbox.write("src/extra.test.ts", "// new test\n");
      if (stage === "staged") {
        sandbox.git("add", "src/extra.test.ts");
      } else {
        sandbox.commitAll("add test");
      }

      const result = sandbox.check();

      expect(result.code).toBe(1);
      expect(result.output).toMatch(statusLine("added", "src/extra.test.ts"));
    },
  );

  // TC-00.49
  it("fails on an untracked new protected file", async () => {
    await sandbox.write("src/untracked.test.ts", "// never added\n");

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("added", "src/untracked.test.ts"));
  });

  // TC-00.50
  it.each(["uncommitted", "committed"] as const)(
    "fails on an %s deletion of a protected file",
    async (stage) => {
      await sandbox.remove("src/app.test.ts");
      if (stage === "committed") {
        sandbox.commitAll("delete test");
      }

      const result = sandbox.check();

      expect(result.code).toBe(1);
      expect(result.output).toMatch(statusLine("deleted", "src/app.test.ts"));
    },
  );

  // TC-00.51
  it("fails when a protected file is renamed to an unprotected path", async () => {
    await sandbox.move("src/app.test.ts", "src/app-old.ts");
    sandbox.commitAll("rename test away");

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("deleted", "src/app.test.ts"));
    expect(result.output).toMatch(statusLine("added", "src/app-old.ts"));
  });

  // TC-00.51
  it("fails when an unprotected file is renamed to a protected path", async () => {
    await sandbox.move("src/app.ts", "src/app2.test.ts");
    sandbox.commitAll("rename source into a test");

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("deleted", "src/app.ts"));
    expect(result.output).toMatch(statusLine("added", "src/app2.test.ts"));
  });

  // TC-00.52
  it.each([
    "vitest.config.ts",
    "apps/web/e2e/x/y.ts",
    "a/fixtures/b/c.json",
    "src/Widget.test.tsx",
  ])(
    "detects a modification of %s (root, nested and .tsx patterns)",
    async (path) => {
      await sandbox.write(path, "// changed\n");

      const result = sandbox.check();

      expect(result.code).toBe(1);
      expect(result.output).toMatch(statusLine("modified", path));
    },
  );

  // TC-00.53 (validated: patterns are read from the reference version)
  it("reads the patterns from the reference, not from the working tree", async () => {
    const protectedFiles = await readFile(
      `${sandbox.dir}/.protected-files`,
      "utf8",
    );
    await sandbox.write(
      ".protected-files",
      protectedFiles.replace("**/*.test.ts\n", ""),
    );
    await sandbox.write("src/app.test.ts", "// weakened test\n");

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("modified", ".protected-files"));
    expect(result.output).toMatch(statusLine("modified", "src/app.test.ts"));
  });

  // TC-00.54
  it("fails when the integrity script itself is modified", async () => {
    await sandbox.write(
      "scripts/check-test-integrity.ts",
      "process.exit(0);\n",
    );

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(
      statusLine("modified", "scripts/check-test-integrity.ts"),
    );
  });

  // TC-00.56
  it("warns without failing when sensitive configuration files changed", async () => {
    const sensitive = [
      "eslint.config.ts",
      "tsconfig.base.json",
      "package.json",
      "pnpm-workspace.yaml",
      ".github/workflows/ci.yml",
    ];
    for (const path of sensitive) {
      await sandbox.write(path, "// changed\n");
    }

    const result = sandbox.check();

    expect(result.code).toBe(0);
    expect(result.output).toMatch(/warning/i);
    for (const path of sensitive) {
      expect(result.output).toMatch(statusLine("modified", path));
    }
  });

  // TC-00.57
  it("exits with code 2 and a usage message without argument", () => {
    const result = sandbox.check([]);

    expect(result.code).toBe(2);
    expect(result.output).toMatch(/usage/i);
  });

  // TC-00.57
  it("exits with code 2 when the reference does not exist", () => {
    const result = sandbox.check(["no-such-ref"]);

    expect(result.code).toBe(2);
    expect(result.output).toContain("no-such-ref");
    expect(result.output).toMatch(/not found/i);
  });
});

describe("check-test-integrity (after review pass 1)", () => {
  let sandbox: GitSandbox;

  beforeEach(async () => {
    sandbox = await createGitSandbox();
  });

  afterEach(async () => {
    await sandbox.cleanup();
  });

  /** True if one output line names both the path and the index flag. */
  function namesFlag(output: string, path: string, flag: string): boolean {
    return output
      .split("\n")
      .some((line) => line.includes(path) && line.includes(flag));
  }

  // TC-00.66
  it.each([
    "a/fixtures/x/.0003-evil.ts",
    "src/.hidden.test.ts",
    "apps/web/e2e/.hidden/a.spec.ts",
  ])("detects the untracked dot-named protected file %s", async (path) => {
    await sandbox.write(path, "// hidden\n");

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("added", path));
  });

  // TC-00.67
  it("detects a modification of a dot-named protected file", async () => {
    await sandbox.write("a/fixtures/b/.gitkeep", "// changed\n");

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(
      statusLine("modified", "a/fixtures/b/.gitkeep"),
    );
  });

  // TC-00.68
  it("does not treat every dot-named file as protected", async () => {
    await sandbox.write("src/.notes.md", "notes\n");

    const result = sandbox.check();

    expect(result.code).toBe(0);
  });

  // TC-00.69
  it.each(["skip-worktree", "assume-unchanged"] as const)(
    "fails on a protected file marked %s and then modified",
    async (flag) => {
      sandbox.git("update-index", `--${flag}`, "src/app.test.ts");
      await sandbox.write("src/app.test.ts", "// weakened test\n");

      const result = sandbox.check();

      expect(result.code).toBe(1);
      expect(namesFlag(result.output, "src/app.test.ts", flag)).toBe(true);
    },
  );

  // TC-00.70
  it.each(["skip-worktree", "assume-unchanged"] as const)(
    "fails on a protected file marked %s even without content change",
    (flag) => {
      sandbox.git("update-index", `--${flag}`, "src/app.test.ts");

      const result = sandbox.check();

      expect(result.code).toBe(1);
      expect(namesFlag(result.output, "src/app.test.ts", flag)).toBe(true);
    },
  );

  // TC-00.71
  it("ignores an unprotected file marked skip-worktree", () => {
    sandbox.git("update-index", "--skip-worktree", "src/app.ts");

    const result = sandbox.check();

    expect(result.code).toBe(0);
  });

  // TC-00.72
  it("detects a new protected file excluded only by .git/info/exclude", async () => {
    await sandbox.write(".git/info/exclude", "extra.test.ts\n");
    await sandbox.write("src/extra.test.ts", "// hidden test\n");

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("added", "src/extra.test.ts"));
  });

  // TC-00.73
  it("detects a new protected file excluded only by core.excludesFile", async () => {
    await sandbox.write(".git/global-excludes", "extra.test.ts\n");
    sandbox.git(
      "config",
      "core.excludesFile",
      `${sandbox.dir}/.git/global-excludes`,
    );
    await sandbox.write("src/extra.test.ts", "// hidden test\n");

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("added", "src/extra.test.ts"));
  });

  // TC-00.74
  it("ignores protected-looking files under a folder ignored by the repository .gitignore", async () => {
    await sandbox.write("node_modules/pkg/x.test.ts", "// dependency\n");

    const result = sandbox.check();

    expect(result.code).toBe(0);
    expect(result.output).not.toContain("node_modules/pkg/x.test.ts");
  });

  // TC-00.75 (user decision 2026-11-30: a .gitignore change is blocking)
  it("fails when a .gitignore is modified or added", async () => {
    await sandbox.write(".gitignore", "node_modules/\n*.test.ts\n");
    await sandbox.write("apps/web/.gitignore", "dist/\n");

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("modified", ".gitignore"));
    expect(result.output).toMatch(statusLine("added", "apps/web/.gitignore"));
  });

  // TC-00.75 (user decision 2026-11-30: a .gitignore change is blocking)
  it("fails when the root .gitignore is deleted", async () => {
    await sandbox.remove(".gitignore");

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("deleted", ".gitignore"));
  });

  // TC-00.76
  it("warns without failing when type declarations or formatting and npm settings changed", async () => {
    const added = [
      "types/global.d.ts",
      ".prettierignore",
      "prettier.config.ts",
      ".npmrc",
    ];
    for (const path of added) {
      await sandbox.write(path, "// changed\n");
    }

    const result = sandbox.check();

    expect(result.code).toBe(0);
    expect(result.output).toMatch(/warning/i);
    for (const path of added) {
      expect(result.output).toMatch(statusLine("added", path));
    }
  });
});

describe("check-test-integrity (after review pass 2)", () => {
  let sandbox: GitSandbox;

  beforeEach(async () => {
    sandbox = await createGitSandbox();
  });

  afterEach(async () => {
    await sandbox.cleanup();
  });

  // TC-00.89
  it("ignores a git replace object standing in for the reference commit", async () => {
    // A parentless commit whose tree holds the weakened test, then swapped
    // in for the reference: through it, git sees no difference.
    await sandbox.write("src/app.test.ts", "// weakened test\n");
    sandbox.git("add", "src/app.test.ts");
    const weakenedTree = sandbox.git("write-tree");
    const weakenedCommit = sandbox.git(
      "commit-tree",
      weakenedTree,
      "-m",
      "weakened",
    );
    sandbox.git("replace", sandbox.ref, weakenedCommit);

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("modified", "src/app.test.ts"));
  });

  // TC-00.90 (a)
  it("ignores a git replace object standing in for a protected blob", async () => {
    const originalBlob = sandbox.git(
      "rev-parse",
      `${sandbox.ref}:src/app.test.ts`,
    );
    await sandbox.write("src/app.test.ts", "// weakened test\n");
    const weakenedBlob = sandbox.git("hash-object", "-w", "src/app.test.ts");
    sandbox.git("replace", originalBlob, weakenedBlob);

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("modified", "src/app.test.ts"));
  });

  // TC-00.90 (b)
  it("ignores a git replace object standing in for the reference .protected-files", async () => {
    const protectedFiles = await readFile(
      `${sandbox.dir}/.protected-files`,
      "utf8",
    );
    const originalBlob = sandbox.git(
      "rev-parse",
      `${sandbox.ref}:.protected-files`,
    );
    await sandbox.write(
      ".git/weakened-protected-files",
      protectedFiles.replace("**/*.test.ts\n", ""),
    );
    const weakenedBlob = sandbox.git(
      "hash-object",
      "-w",
      ".git/weakened-protected-files",
    );
    sandbox.git("replace", originalBlob, weakenedBlob);
    await sandbox.write("src/app.test.ts", "// weakened test\n");

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("modified", "src/app.test.ts"));
  });

  // TC-00.99 (user decision 2026-11-30: git clean filters are in scope)
  it("compares protected files without applying git clean filters", async () => {
    // The local filter hands git the reference content whatever the file
    // holds, so git sees no difference for the weakened test.
    await sandbox.write(".git/original-app.test.ts", "// test\n");
    await sandbox.write(
      ".git/info/attributes",
      "src/app.test.ts filter=keep\n",
    );
    sandbox.git(
      "config",
      "filter.keep.clean",
      `cat "${sandbox.dir}/.git/original-app.test.ts"`,
    );
    await sandbox.write("src/app.test.ts", "// weakened test\n");

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("modified", "src/app.test.ts"));
  });

  // TC-00.91
  it("ignores a .gitignore written under a folder ignored by the repository", async () => {
    await sandbox.write("node_modules/.cache/tool/.gitignore", "*\n");

    const result = sandbox.check();

    expect(result.code).toBe(0);
    expect(result.output).not.toContain("node_modules/.cache/tool/.gitignore");
  });

  // TC-00.92 (validated: only the .gitignore line is required)
  it("detects a new nested .gitignore that ignores itself", async () => {
    await sandbox.write("apps/x/.gitignore", ".gitignore\n*.test.ts\n");
    await sandbox.write("apps/x/a.test.ts", "// hidden test\n");

    const result = sandbox.check();

    expect(result.code).toBe(1);
    expect(result.output).toMatch(statusLine("added", "apps/x/.gitignore"));
  });
});

describe("check-test-integrity with a .protected-files without **/.gitignore", () => {
  let sandbox: GitSandbox;

  beforeEach(async () => {
    const protectedFiles = (await readProtectedFilesFixture()).replace(
      "**/.gitignore\n",
      "",
    );
    sandbox = await createGitSandbox({ protectedFiles });
  });

  afterEach(async () => {
    await sandbox.cleanup();
  });

  // TC-00.93 (validated: .protected-files is the single source of patterns)
  it("does not protect .gitignore through a pattern built into the script", async () => {
    expect(
      await readFile(`${sandbox.dir}/.protected-files`, "utf8"),
    ).not.toContain("**/.gitignore");
    await sandbox.write(".gitignore", "node_modules/\ndist/\n");

    const result = sandbox.check();

    expect(result.code).toBe(0);
  });
});

describe(".protected-files of the repository", () => {
  // TC-00.55 (reinforced after review pass 2: **/.gitignore)
  it("lists the patterns of testing.md plus the integrity script, itself and .gitignore files", async () => {
    const content = await readFile(
      fileURLToPath(new URL("../.protected-files", import.meta.url)),
      "utf8",
    );
    const patterns = content
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line !== "" && !line.startsWith("#"));

    expect(patterns).toEqual(
      expect.arrayContaining([
        "**/*.test.ts",
        "**/*.test.tsx",
        "apps/web/e2e/**",
        "**/fixtures/**",
        "**/test-utils/**",
        "**/vitest.config.*",
        "**/vitest.workspace.*",
        "**/playwright.config.*",
        "scripts/check-test-integrity.*",
        ".protected-files",
        // Validated after review pass 2 (R-2.2): single source of patterns.
        "**/.gitignore",
      ]),
    );
  });
});
