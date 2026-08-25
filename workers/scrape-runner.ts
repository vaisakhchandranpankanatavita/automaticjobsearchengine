// CLI entry point for running an Indeed scrape.
// Usage: tsx workers/scrape-runner.ts --runId=<id>
//    or: tsx workers/scrape-runner.ts --query="software engineer" --location="Remote"
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { searchIndeedJobs } from "../src/server/scraper/indeed-search";
import { fetchIndeedJobDescription } from "../src/server/scraper/indeed-job-detail";
import { launchChromium } from "../src/lib/playwright-browser";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

function parseArgs() {
  const args = new Map<string, string>();
  for (const arg of process.argv.slice(2)) {
    const [key, ...rest] = arg.replace(/^--/, "").split("=");
    args.set(key, rest.join("="));
  }
  return args;
}

async function main() {
  const args = parseArgs();
  const runId = args.get("runId");

  const run = runId
    ? await prisma.scrapeRun.findUniqueOrThrow({ where: { id: runId } })
    : await prisma.scrapeRun.create({
        data: {
          query: args.get("query") ?? "",
          location: args.get("location"),
          status: "RUNNING",
        },
      });

  console.log(`[scrape-runner] starting run ${run.id} query="${run.query}"`);

  try {
    const cards = await searchIndeedJobs({
      query: run.query,
      location: run.location ?? undefined,
    });

    console.log(`[scrape-runner] found ${cards.length} listings, checking for new ones`);

    let newJobsCount = 0;
    const browser = await launchChromium({ headless: true });

    try {
      for (const card of cards) {
        const existing = await prisma.job.findUnique({
          where: { source_externalId: { source: "indeed", externalId: card.externalId } },
        });
        if (existing) continue;

        const descriptionRaw = await fetchIndeedJobDescription(card.url, browser).catch(
          () => ""
        );

        await prisma.job.create({
          data: {
            source: "indeed",
            externalId: card.externalId,
            title: card.title,
            company: card.company,
            location: card.location,
            url: card.url,
            descriptionRaw,
            salaryText: card.salaryText,
            easyApply: card.easyApply,
            scrapeRunId: run.id,
          },
        });
        newJobsCount++;
      }
    } finally {
      await browser.close();
    }

    await prisma.scrapeRun.update({
      where: { id: run.id },
      data: { status: "SUCCESS", finishedAt: new Date(), jobsFound: newJobsCount },
    });

    console.log(`[scrape-runner] done. ${newJobsCount} new jobs saved.`);
  } catch (error) {
    console.error("[scrape-runner] failed", error);
    await prisma.scrapeRun.update({
      where: { id: run.id },
      data: {
        status: "FAILED",
        finishedAt: new Date(),
        errorMessage: error instanceof Error ? error.message : String(error),
      },
    });
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main();
