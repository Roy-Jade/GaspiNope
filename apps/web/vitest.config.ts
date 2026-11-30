import { configDefaults, defineProject } from "vitest/config";

export default defineProject({
  test: {
    name: "web",
    include: ["src/**/*.test.{ts,tsx}"],
    exclude: [...configDefaults.exclude, "**/fixtures/**"],
    // DOM environment and Testing Library come with the first UI block (decision 20).
    environment: "node",
  },
});
