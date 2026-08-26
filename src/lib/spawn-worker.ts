import { spawn } from "node:child_process";
import { openSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const LOG_DIR = path.join(process.cwd(), "storage", "logs");

/**
 * Spawn a worker script (workers/scrape-runner.ts, workers/apply-runner.ts)
 * as a detached background process, redirecting its stdout/stderr to a log
 * file instead of discarding them — otherwise any error the worker hits
 * (a bad selector, a failed screenshot, a crash before it can update its own
 * DB row) is invisible and undebuggable.
 */
export async function spawnWorker(
  workerFile: string,
  args: string[],
  logName: string
): Promise<{ logPath: string }> {
  await mkdir(LOG_DIR, { recursive: true });
  const logPath = path.join(LOG_DIR, `${logName}.log`);
  const fd = openSync(logPath, "a");

  const workerPath = path.join(process.cwd(), "workers", workerFile);
  const child = spawn(
    process.execPath,
    ["--import", "tsx", workerPath, ...args],
    {
      cwd: process.cwd(),
      detached: true,
      stdio: ["ignore", fd, fd],
      env: process.env,
    }
  );
  child.unref();

  return { logPath };
}
