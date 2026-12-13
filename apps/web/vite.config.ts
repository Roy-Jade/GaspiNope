import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// The single .env file lives at the repository root (decision 8).
const ENV_DIR = fileURLToPath(new URL("../..", import.meta.url));

export default defineConfig(({ mode }) => {
  // Empty prefix: read server variables (PORT) for the dev proxy only.
  // They are not exposed to the client bundle (only VITE_* would be).
  const env = loadEnv(mode, ENV_DIR, "");
  const serverPort = env.PORT ?? "3000";

  return {
    plugins: [react()],
    server: {
      // Same origin in development: the browser calls /api, Vite relays it
      // to the Fastify server, so no CORS is needed (decision 35).
      proxy: {
        "/api": `http://localhost:${serverPort}`,
      },
    },
  };
});
