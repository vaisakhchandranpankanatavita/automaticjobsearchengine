// CLI entry point for running one auto-apply attempt.
// Usage: tsx workers/apply-runner.ts --runId=<id> [--autoSubmit]
import "dotenv/config";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { runApplySession } from "../src/server/apply/apply-session";
import { readDocumentFile } from "../src/lib/storage";
import { transitionApplicationStatus } from "../src/lib/application-status";
import { mkdir, writeFile } from "node:fs/promises";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

function parseArgs() {
  const args = new Map<string, string | boolean>();
  for (const arg of process.argv.slice(2)) {
    if (arg === "--autoSubmit") {
      args.set("autoSubmit", true);
      continue;
    }
    const [key, ...rest] = arg.replace(/^--/, "").split("=");
    args.set(key, rest.join("="));
  }
  return args;
}

async function main() {
  const args = parseArgs();
  const runId = args.get("runId") as string | undefined;
  const autoSubmit = Boolean(args.get("autoSubmit"));

  if (!runId) throw new Error("--runId is required");

  const run = await prisma.applyRun.findUniqueOrThrow({
    where: { id: runId },
    include: { application: { include: { job: true, documents: true } } },
  });

  console.log(`[apply-runner] starting run ${run.id} autoSubmit=${autoSubmit}`);

  try {
    const profile = await prisma.masterResumeProfile.findFirst();
    if (!profile) throw new Error("No master resume profile set up");

    const resumeDoc = run.application.documents
      .filter((d) => d.type === "RESUME")
      .sort((a, b) => b.version - a.version)[0];
    if (!resumeDoc) throw new Error("No generated resume document found");

    const resumeBuffer = await readDocumentFile(resumeDoc.filePath);
    const tmpResumePath = path.join(
      process.cwd(),
      "storage",
      "documents",
      run.application.id,
      "_apply-tmp-resume.pdf"
    );
    await mkdir(path.dirname(tmpResumePath), { recursive: true });
    await writeFile(tmpResumePath, resumeBuffer);

    const result = await runApplySession({
      jobUrl: run.application.job.url,
      profile: {
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        location: profile.location,
      },
      resumeFilePath: tmpResumePath,
      autoSubmit,
    });

    let screenshotPath: string | null = null;
    if (result.screenshotBuffer) {
      const relPath = path.join(run.application.id, `apply-screenshot-${run.id}.png`);
      const fullPath = path.join(process.cwd(), "storage", "documents", relPath);
      await mkdir(path.dirname(fullPath), { recursive: true });
      await writeFile(fullPath, result.screenshotBuffer);
      screenshotPath = relPath;
    }

    await prisma.applyRun.update({
      where: { id: run.id },
      data: {
        status: result.errorMessage && !result.submitted ? "NEEDS_REVIEW" : "SUCCESS",
        finishedAt: new Date(),
        flowType: result.flowType,
        stepsLogJson: result.stepsLog as unknown as object,
        screenshotPath,
        errorMessage: result.errorMessage,
        requiresReview: result.requiresReview,
        submitted: result.submitted,
      },
    });

    await transitionApplicationStatus(
      run.application.id,
      result.submitted ? "APPLIED" : "NEEDS_REVIEW",
      result.errorMessage
    );

    console.log(
      `[apply-runner] done. submitted=${result.submitted} flowType=${result.flowType}`
    );
  } catch (error) {
    console.error("[apply-runner] failed", error);
    await prisma.applyRun.update({
      where: { id: run.id },
      data: {
        status: "FAILED",
        finishedAt: new Date(),
        errorMessage: error instanceof Error ? error.message : String(error),
      },
    });
    await transitionApplicationStatus(
      run.application.id,
      "FAILED",
      error instanceof Error ? error.message : String(error)
    );
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main();
