import { stat } from "node:fs/promises";
import path from "node:path";
import fastifyStatic from "@fastify/static";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { sendNotFound } from "../errors/error-handler.ts";

const API_PREFIX = "/api";
const INDEX_FILE = "index.html";

async function isDirectory(folder: string): Promise<boolean> {
  try {
    return (await stat(folder)).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Decoded path, as the router sees it: `/%61pi/v1/nope` is an API path.
 * Malformed encodings never get here (rejected before routing).
 */
function pathnameOf(request: FastifyRequest): string {
  const queryStart = request.url.indexOf("?");
  const raw =
    queryStart === -1 ? request.url : request.url.slice(0, queryStart);
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function isApiPath(pathname: string): boolean {
  return pathname === API_PREFIX || pathname.startsWith(`${API_PREFIX}/`);
}

/**
 * Paths a client-side router may own: GET (or HEAD) outside /api whose last
 * segment has no extension. A missing file with an extension (a stale asset,
 * a probe) stays a 404 instead of silently receiving the page.
 */
function isClientRoute(request: FastifyRequest): boolean {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return false;
  }
  const pathname = pathnameOf(request);
  const lastSegment = pathname.slice(pathname.lastIndexOf("/") + 1);
  return !isApiPath(pathname) && path.posix.extname(lastSegment) === "";
}

/**
 * Serves the front build (same origin as the API, decision 26) and answers
 * every unmatched request: Problem Details 404 under /api and for missing
 * files, index.html for client-side routes.
 *
 * A missing build folder is not fatal: in development the front is served
 * by Vite and only the API is needed.
 */
export async function registerWebApp(
  app: FastifyInstance,
  webDistPath: string,
): Promise<void> {
  const root = path.resolve(webDistPath);
  const available = await isDirectory(root);

  if (available) {
    await app.register(fastifyStatic, { root, index: [INDEX_FILE] });
  } else {
    app.log.warn(
      { webDistPath, resolvedPath: root },
      `Front build folder not found (${root}): only the API is served`,
    );
  }

  app.setNotFoundHandler((request, reply) => {
    if (available && isClientRoute(request)) {
      return reply.sendFile(INDEX_FILE);
    }
    return sendNotFound(reply);
  });
}
