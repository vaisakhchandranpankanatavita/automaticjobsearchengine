import type { Browser } from "playwright";
import { chromium } from "playwright";
import { indeedSelectors } from "@/lib/indeed-selectors";

export async function fetchIndeedJobDescription(
  url: string,
  browser?: Browser
): Promise<string> {
  const ownBrowser = browser ?? (await chromium.launch({ headless: true }));

  try {
    const page = await ownBrowser.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(indeedSelectors.jobDescription, { timeout: 15000 }).catch(() => null);

    const description = await page
      .$eval(indeedSelectors.jobDescription, (el) => el.textContent?.trim() ?? "")
      .catch(() => "");

    await page.close();
    return description;
  } finally {
    if (!browser) await ownBrowser.close();
  }
}
