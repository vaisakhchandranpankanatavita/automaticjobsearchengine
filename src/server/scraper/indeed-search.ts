import { indeedSelectors } from "@/lib/indeed-selectors";
import { launchChromium } from "@/lib/playwright-browser";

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
  const { query, location, maxPages = 2 } = params;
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
