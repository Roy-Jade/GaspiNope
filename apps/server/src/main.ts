import type { FastifyInstance } from "fastify";
import { ConfigError, loadConfig, type Config } from "./core/config/config.ts";
import { startServer } from "./server.ts";

// Beyond this delay a stuck shutdown is abandoned (the orchestrator would
// kill the process anyway): a fixed safety net, not an installation setting.
const SHUTDOWN_TIMEOUT_MS = 10_000;

function describe(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error);
  }
  return error.cause instanceof Error
    ? `${error.message} (${error.cause.message})`
    : error.message;
}

function readConfig(): Config | undefined {
  try {
    return loadConfig(process.env);
  } catch (error) {
    if (error instanceof ConfigError) {
      // A configuration mistake is the operator's to fix: a clear message,
      // no stack trace.
      process.stderr.write(`${error.message}\n`);
      return undefined;
    }
    throw error;
  }
}

async function start(config: Config): Promise<FastifyInstance | undefined> {
  try {
    return await startServer(config);
  } catch (error) {
    process.stderr.write(`Server failed to start: ${describe(error)}\n`);
    return undefined;
  }
}

function handleShutdown(app: FastifyInstance): void {
  let closing = false;
  const shutdown = (signal: NodeJS.Signals): void => {
    if (closing) {
      return;
    }
    closing = true;
    app.log.info({ signal }, "Shutting down");
    setTimeout(() => {
      app.log.error("Shutdown timed out");
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS).unref();
    app.close().then(
      () => {
        process.exitCode = 0;
      },
      (error: unknown) => {
        app.log.error({ err: error }, "Shutdown failed");
        process.exitCode = 1;
      },
    );
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}

const config = readConfig();
const app = config === undefined ? undefined : await start(config);
if (app === undefined) {
  process.exitCode = 1;
} else {
  handleShutdown(app);
}
