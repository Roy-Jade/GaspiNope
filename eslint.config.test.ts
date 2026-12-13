import { fileURLToPath } from "node:url";
import { ESLint, type Linter } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";

// The real repository configuration, run on fixtures that contain the
// offence on purpose. Fixtures are globally ignored by `pnpm lint`: they are
// linted here explicitly (ignore: false), with their own tsconfig for the
// type-aware rules.
const REPO_ROOT = fileURLToPath(new URL(".", import.meta.url));
const FIXTURES = "fixtures/eslint";

const FILES = {
  clean: `${FIXTURES}/apps/server/src/clean.ts`,
  disableNextLine: `${FIXTURES}/apps/server/src/inline-disable-next-line.ts`,
  disableFile: `${FIXTURES}/apps/server/src/inline-disable-file.ts`,
  tsIgnore: `${FIXTURES}/apps/server/src/ts-ignore.ts`,
  tsExpectError: `${FIXTURES}/apps/server/src/ts-expect-error.ts`,
  serverDefaultExport: `${FIXTURES}/apps/server/src/default-export.ts`,
  webDefaultExport: `${FIXTURES}/apps/web/src/DefaultExport.tsx`,
  viteConfig: `${FIXTURES}/apps/web/vite.config.ts`,
  playwrightConfig: `${FIXTURES}/apps/web/playwright.config.ts`,
  floatingPromise: `${FIXTURES}/apps/server/src/floating-promise.ts`,
  imageWithoutAlt: `${FIXTURES}/apps/web/src/ImageWithoutAlt.tsx`,
  conditionalHook: `${FIXTURES}/apps/web/src/ConditionalHook.tsx`,
} as const;

type FixtureName = keyof typeof FILES;

const ERROR = 2;
const NO_INLINE_CONFIG = "no effect because you have 'noInlineConfig'";

describe("ESLint configuration locks", () => {
  const messagesByFile = new Map<string, Linter.LintMessage[]>();

  function messages(name: FixtureName): Linter.LintMessage[] {
    const found = messagesByFile.get(
      fileURLToPath(new URL(FILES[name], import.meta.url)),
    );
    if (found === undefined) {
      throw new Error(`No lint result for ${FILES[name]}`);
    }
    return found;
  }

  function errorRules(name: FixtureName): (string | null)[] {
    return messages(name)
      .filter((message) => message.severity === ERROR)
      .map((message) => message.ruleId);
  }

  beforeAll(async () => {
    const eslint = new ESLint({ cwd: REPO_ROOT, ignore: false });
    const results = await eslint.lintFiles(Object.values(FILES));
    for (const result of results) {
      messagesByFile.set(result.filePath, result.messages);
    }
  }, 120_000);

  // TC-00.58
  it("reports nothing on a conforming file", () => {
    expect(messages("clean")).toEqual([]);
  });

  // TC-00.59
  it.each(["disableNextLine", "disableFile"] as const)(
    "ignores and reports an inline disable directive (%s)",
    (name) => {
      expect(errorRules(name)).toContain("@typescript-eslint/no-explicit-any");
      expect(
        messages(name).some(
          (message) =>
            message.ruleId === null &&
            message.message.includes(NO_INLINE_CONFIG),
        ),
      ).toBe(true);
    },
  );

  // TC-00.60
  it.each(["tsIgnore", "tsExpectError"] as const)(
    "forbids the %s comment",
    (name) => {
      expect(errorRules(name)).toContain("@typescript-eslint/ban-ts-comment");
    },
  );

  // TC-00.61
  it.each(["serverDefaultExport", "webDefaultExport"] as const)(
    "forbids default exports in source files (%s)",
    (name) => {
      expect(errorRules(name)).toContain("no-restricted-exports");
    },
  );

  // TC-00.62
  it.each(["viteConfig", "playwrightConfig"] as const)(
    "allows the default export of tool configuration files (%s)",
    (name) => {
      expect(errorRules(name)).not.toContain("no-restricted-exports");
    },
  );

  // TC-00.63
  it("reports floating promises (type-aware linting works)", () => {
    expect(errorRules("floatingPromise")).toContain(
      "@typescript-eslint/no-floating-promises",
    );
  });

  // TC-00.64
  it("runs jsx-a11y under ESLint 10", () => {
    expect(errorRules("imageWithoutAlt")).toContain("jsx-a11y/alt-text");
  });

  // TC-00.65
  it("enforces the rules of hooks", () => {
    expect(errorRules("conditionalHook")).toContain(
      "react-hooks/rules-of-hooks",
    );
  });
});
