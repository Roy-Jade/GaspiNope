import js from "@eslint/js";
import prettierConfig from "eslint-config-prettier";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores([
    "**/dist/",
    "**/coverage/",
    "**/playwright-report/",
    "**/test-results/",
    "**/blob-report/",
    // Fixtures may intentionally contain faulty code (e.g. the lint lock
    // tests); the tests lint them explicitly.
    "**/fixtures/",
  ]),

  {
    // Safeguards (ADR-0011): a rule cannot be switched off from the code.
    // Inline directives are ignored and reported.
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: "error",
      reportUnusedInlineConfigs: "error",
    },
  },

  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,

  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Forbid every TypeScript suppression comment, even with a description.
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-check": false,
          "ts-expect-error": true,
          "ts-ignore": true,
          "ts-nocheck": true,
        },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      // Named exports only (docs/conventions/code.md).
      "no-restricted-exports": [
        "error",
        {
          restrictDefaultExports: {
            direct: true,
            named: true,
            defaultFrom: true,
            namedFrom: true,
            namespaceFrom: true,
          },
        },
      ],
    },
  },

  {
    // Files that must use a default export: tool configuration files (their
    // loader requires it) and declarations of untyped third-party modules
    // (they describe the module's existing default export).
    files: ["**/*.config.ts", "**/*.config.mts", "types/**/*.d.ts"],
    rules: {
      "no-restricted-exports": "off",
    },
  },

  {
    files: ["**/*.tsx"],
    extends: [jsxA11y.flatConfigs.strict, reactHooks.configs.flat.recommended],
    rules: {
      // Off in the strict preset (risk of false positives on complex
      // components). Enabled on purpose: icon-only buttons (add, delete,
      // scan) must expose an accessible name to screen readers.
      "jsx-a11y/control-has-associated-label": "error",
    },
  },

  // Last: turns off the rules that would conflict with Prettier.
  prettierConfig,
);
