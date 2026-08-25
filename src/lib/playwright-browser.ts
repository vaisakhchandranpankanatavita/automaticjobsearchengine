import { existsSync } from "node:fs";
import { chromium, type Browser, type LaunchOptions } from "playwright";

// Some sandboxed environments pre-install a Chromium build under a fixed
// path that may not match the exact revision this project's Playwright
// version expects to download. Prefer that pre-installed browser when
// present instead of triggering a download.
const SANDBOX_CHROMIUM_PATH = "/opt/pw-browsers/chromium";

export function launchChromium(options: LaunchOptions = {}): Promise<Browser> {
  const executablePath = existsSync(SANDBOX_CHROMIUM_PATH)
    ? SANDBOX_CHROMIUM_PATH
    : undefined;
  return chromium.launch({ ...options, executablePath });
}
