import { configDefaults, defineProject } from "vitest/config";

export default defineProject({
  test: {
    name: "server",
    include: ["src/**/*.test.ts"],
    // Fixtures (migrations, static files) are loaded by tests, never run.
    exclude: [...configDefaults.exclude, "**/fixtures/**"],
    environment: "node",
  },
});
