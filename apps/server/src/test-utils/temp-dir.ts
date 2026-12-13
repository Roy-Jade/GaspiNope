import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export interface TempDir {
  path: string;
  cleanup: () => Promise<void>;
}

/** Creates a fresh temporary directory, removed by `cleanup()`. */
export async function createTempDir(): Promise<TempDir> {
  const path = await mkdtemp(join(tmpdir(), "gaspinope-test-"));
  return {
    path,
    cleanup: () => rm(path, { recursive: true, force: true }),
  };
}
