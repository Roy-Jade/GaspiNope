import { fileURLToPath } from "node:url";

/** Root of the server package (`apps/server`). */
export const SERVER_DIR = fileURLToPath(new URL("../../", import.meta.url));

/** Entry point started as a real process by the process-level tests. */
export const MAIN_PATH = fileURLToPath(new URL("../main.ts", import.meta.url));

/** Minimal front build served by the static-file tests. */
export const WEB_DIST_FIXTURE = fileURLToPath(
  new URL("../fixtures/web-dist", import.meta.url),
);

/** File placed next to (outside of) the served folder: must never be served. */
export const OUTSIDE_WEB_DIST_FIXTURE = fileURLToPath(
  new URL("../fixtures/outside-web-dist.txt", import.meta.url),
);

/** Marker contained in OUTSIDE_WEB_DIST_FIXTURE. */
export const OUTSIDE_WEB_DIST_MARKER = "OUTSIDE-WEB-DIST-SENTINEL";
