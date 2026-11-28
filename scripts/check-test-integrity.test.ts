import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createGitSandbox,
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

describe(".protected-files of the repository", () => {
  // TC-00.55
  it("lists the patterns of testing.md plus the integrity script and itself", async () => {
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
      ]),
    );
  });
});
