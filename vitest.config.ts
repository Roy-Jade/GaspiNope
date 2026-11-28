import { configDefaults, defineConfig } from "vitest/config";

// Vitest 4+ dropped vitest.workspace: projects are declared here (decision 19).
export default defineConfig({
  test: {
    projects: [
      "apps/server",
      "apps/web",
      "packages/shared",
      {
        // Repository tooling: lint locks and the test-integrity script.
        test: {
          name: "tooling",
          include: ["*.test.ts", "scripts/**/*.test.ts"],
          exclude: [...configDefaults.exclude, "**/fixtures/**"],
          environment: "node",
        },
      },
    ],
  },
});
