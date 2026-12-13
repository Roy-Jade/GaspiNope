import { spawn, type ChildProcess } from "node:child_process";
import { MAIN_PATH, SERVER_DIR } from "./paths.ts";

export interface ServerProcess {
  child: ChildProcess;
  stdout: () => string;
  stderr: () => string;
  /** Resolves with the exit code (or signal name), rejects after `timeoutMs`. */
  waitForExit: (timeoutMs: number) => Promise<number | string>;
  /** Kills the process if it is still running (test cleanup). */
  kill: () => void;
}

/**
 * Starts `node src/main.ts` as a real process, with a minimal environment:
 * nothing from the developer's shell or `.env` leaks into the test.
 */
export function spawnServer(env: Record<string, string>): ServerProcess {
  const child = spawn(process.execPath, [MAIN_PATH], {
    cwd: SERVER_DIR,
    env: { PATH: process.env.PATH ?? "", ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (chunk: Buffer) => {
    stdout += chunk.toString("utf8");
  });
  child.stderr.on("data", (chunk: Buffer) => {
    stderr += chunk.toString("utf8");
  });

  const exited = new Promise<number | string>((resolve) => {
    child.once("exit", (code, signal) => {
      resolve(code ?? signal ?? "unknown");
    });
  });

  const waitForExit = (timeoutMs: number): Promise<number | string> =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(
          new Error(
            `Server process did not exit within ${String(timeoutMs)} ms`,
          ),
        );
      }, timeoutMs);
      void exited.then((result) => {
        clearTimeout(timer);
        resolve(result);
      });
    });

  const kill = (): void => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill("SIGKILL");
    }
  };

  return {
    child,
    stdout: () => stdout,
    stderr: () => stderr,
    waitForExit,
    kill,
  };
}

/** Polls `url` until it answers 200, or rejects after `timeoutMs`. */
export async function waitForHealthy(
  url: string,
  timeoutMs: number,
): Promise<Response> {
  const deadline = Date.now() + timeoutMs;
  let lastError: unknown = undefined;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.status === 200) {
        return response;
      }
      lastError = new Error(`Unexpected status ${String(response.status)}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`${url} was not healthy within ${String(timeoutMs)} ms`, {
    cause: lastError,
  });
}
