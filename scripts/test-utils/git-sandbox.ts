import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The real integrity script of the repository, run against the sandbox. */
export const INTEGRITY_SCRIPT = fileURLToPath(
  new URL("../check-test-integrity.ts", import.meta.url),
);

const PROTECTED_FILES_FIXTURE = fileURLToPath(
  new URL("../fixtures/integrity/protected-files", import.meta.url),
);

/** Content of the sandbox's `.protected-files` fixture. */
export function readProtectedFilesFixture(): Promise<string> {
  return readFile(PROTECTED_FILES_FIXTURE, "utf8");
}

/** Files present in every sandbox at the reference commit. */
export const BASE_FILES: Readonly<Record<string, string>> = {
  "src/app.ts": "export const app = 1;\n",
  "src/app.test.ts": "// test\n",
  "src/Widget.test.tsx": "// component test\n",
  "vitest.config.ts": "// root vitest config\n",
  "apps/web/e2e/x/y.ts": "// deeply nested e2e helper\n",
  "a/fixtures/b/c.json": "{}\n",
  // Protected file whose name starts with a dot (TC-00.67).
  "a/fixtures/b/.gitkeep": "",
  // The repository's own ignore rules (TC-00.74, TC-00.75).
  ".gitignore": "node_modules/\n",
  "scripts/check-test-integrity.ts": "// integrity script\n",
  "eslint.config.ts": "// eslint\n",
  "tsconfig.base.json": "{}\n",
  "package.json": "{}\n",
  "pnpm-workspace.yaml": "packages: []\n",
  ".github/workflows/ci.yml": "name: ci\n",
};

/** Isolates git from the developer's global and system configuration. */
const GIT_ENV: NodeJS.ProcessEnv = {
  PATH: process.env.PATH ?? "",
  HOME: tmpdir(),
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.invalid",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.invalid",
};

export interface CheckResult {
  code: number | null;
  /** stdout and stderr concatenated. */
  output: string;
}

export interface GitSandbox {
  dir: string;
  /** Hash of the reference commit (the "red tests" commit). */
  ref: string;
  write: (path: string, content: string) => Promise<void>;
  remove: (path: string) => Promise<void>;
  move: (from: string, to: string) => Promise<void>;
  git: (...args: string[]) => string;
  commitAll: (message: string) => void;
  check: (args?: string[]) => CheckResult;
  cleanup: () => Promise<void>;
}

export interface GitSandboxOptions {
  /**
   * Content of `.protected-files` at the reference commit. Defaults to the
   * `.protected-files` fixture.
   */
  protectedFiles?: string;
}

/**
 * Creates a real temporary git repository holding BASE_FILES and the
 * `.protected-files` fixture (or `options.protectedFiles`), committed as
 * the reference.
 */
export async function createGitSandbox(
  options: GitSandboxOptions = {},
): Promise<GitSandbox> {
  const dir = await mkdtemp(join(tmpdir(), "gaspinope-integrity-"));

  const git = (...args: string[]): string =>
    execFileSync("git", args, {
      cwd: dir,
      env: GIT_ENV,
      encoding: "utf8",
    }).trim();

  const write = async (path: string, content: string): Promise<void> => {
    const target = join(dir, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  };

  const commitAll = (message: string): void => {
    git("add", "--all");
    git("commit", "--quiet", "--no-gpg-sign", "--allow-empty", "-m", message);
  };

  git("init", "--quiet", "--initial-branch=main");
  await write(
    ".protected-files",
    options.protectedFiles ?? (await readProtectedFilesFixture()),
  );
  for (const [path, content] of Object.entries(BASE_FILES)) {
    await write(path, content);
  }
  commitAll("reference");
  const ref = git("rev-parse", "HEAD");

  return {
    dir,
    ref,
    write,
    remove: (path) => rm(join(dir, path)),
    move: async (from, to) => {
      await mkdir(dirname(join(dir, to)), { recursive: true });
      await rename(join(dir, from), join(dir, to));
    },
    git,
    commitAll,
    check: (args = [ref]) => {
      const result = spawnSync(process.execPath, [INTEGRITY_SCRIPT, ...args], {
        cwd: dir,
        env: GIT_ENV,
        encoding: "utf8",
      });
      return {
        code: result.status,
        output: `${result.stdout}${result.stderr}`,
      };
    },
    cleanup: () => rm(dir, { recursive: true, force: true }),
  };
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Matches an output line `<status> <path>` (decision 37 output contract). */
export function statusLine(
  status: "modified" | "added" | "deleted",
  path: string,
): RegExp {
  return new RegExp(`^\\s*${status}\\s+${escapeRegExp(path)}\\s*$`, "m");
}
