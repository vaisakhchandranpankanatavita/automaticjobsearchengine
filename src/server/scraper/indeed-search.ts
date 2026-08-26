import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { indeedSelectors } from "@/lib/indeed-selectors";
import { launchChromium } from "@/lib/playwright-browser";

// When a search finds nothing, Indeed's markup may have drifted from the
// selectors in indeed-selectors.ts, or Indeed may be serving a different
// page to automated traffic. Save what Playwright actually saw so it can be
// inspected instead of guessing blind.
async function saveDebugSnapshot(page: import("playwright").Page, label: string) {
  try {
    const dir = path.join(process.cwd(), "storage", "debug");
    await mkdir(dir, { recursive: true });
    const stamp = Date.now();
    await writeFile(path.join(dir, `${label}-${stamp}.html`), await page.content());
    await page.screenshot({ path: path.join(dir, `${label}-${stamp}.png`), fullPage: true });
    console.log(`[indeed-search] saved debug snapshot: storage/debug/${label}-${stamp}.{html,png}`);
  } catch (err) {
    console.error("[indeed-search] failed to save debug snapshot", err);
  }
}

export interface ScrapedJobCard {
  externalId: string;
  title: string;
  company: string;
  location: string | null;
  url: string;
  salaryText: string | null;
  easyApply: boolean;
}

function extractExternalId(url: string): string {
  const match = url.match(/jk=([a-f0-9]+)/i);
  if (match) return match[1];
  // Fall back to the full URL if Indeed changes its query param naming.
  return url;
}

export async function searchIndeedJobs(params: {
  query: string;
  location?: string;
  maxPages?: number;
}): Promise<ScrapedJobCard[]> {
  // maxPages defaults to 1: a second (paginated) request to Indeed is what
  // triggered a Cloudflare bot-detection CAPTCHA during testing, while the
  // very first request loaded normally. Stick to a single page per search
  // to avoid tripping that wall; raise this only if you're prepared to
  // handle CAPTCHAs (this project does not attempt to solve them).
  const { query, location, maxPages = 1 } = params;
  const browser = await launchChromium({ headless: true });
  const results: ScrapedJobCard[] = [];

  try {
    const page = await browser.newPage({
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    });

    const searchUrl = new URL("https://www.indeed.com/jobs");
    searchUrl.searchParams.set("q", query);
    if (location) searchUrl.searchParams.set("l", location);

    await page.goto(searchUrl.toString(), { waitUntil: "domcontentloaded" });

    for (let pageIndex = 0; pageIndex < maxPages; pageIndex++) {
      await page.waitForSelector(indeedSelectors.searchResultCard, { timeout: 15000 }).catch(() => null);

      const cards = await page.$$(indeedSelectors.searchResultCard);
      let extractedOnThisPage = 0;

      for (const card of cards) {
        const titleLink = await card.$(indeedSelectors.cardTitleLink);
        if (!titleLink) continue;

        const href = await titleLink.getAttribute("href");
        const title = (await titleLink.textContent())?.trim();
        if (!href || !title) continue;

        const url = new URL(href, "https://www.indeed.com").toString();
        const company = (await card.$eval(indeedSelectors.cardCompany, (el) => el.textContent?.trim()).catch(() => null)) ?? "Unknown";
        const locationText = await card
          .$eval(indeedSelectors.cardLocation, (el) => el.textContent?.trim())
          .catch(() => null);
        const salaryText = await card
          .$eval(indeedSelectors.cardSalary, (el) => el.textContent?.trim())
          .catch(() => null);
        const easyApply = (await card.$(indeedSelectors.cardEasyApplyBadge)) !== null;

        results.push({
          externalId: extractExternalId(url),
          title,
          company,
          location: locationText ?? null,
          url,
          salaryText: salaryText ?? null,
          easyApply,
        });
        extractedOnThisPage++;
      }

      console.log(
        `[indeed-search] page ${pageIndex}: ${cards.length} card(s) matched, ${extractedOnThisPage} extracted`
      );
      if (extractedOnThisPage === 0) {
        // Either the outer card selector matched nothing, or it matched
        // cards but the inner title-link selector inside them didn't —
        // both mean the selectors in indeed-selectors.ts are stale.
        await saveDebugSnapshot(page, `search-page${pageIndex}`);
      }

      const nextLink = await page.$(indeedSelectors.nextPageLink);
      if (!nextLink) break;
      await Promise.all([
        page.waitForLoadState("domcontentloaded"),
        nextLink.click(),
      ]);
      // Pace requests to reduce the chance of rate limiting / blocking.
      await page.waitForTimeout(2000);
    }
  } finally {
    await browser.close();
  }

  return results;
}
