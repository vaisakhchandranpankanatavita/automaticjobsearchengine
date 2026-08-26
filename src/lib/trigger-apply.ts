import { prisma } from "@/lib/prisma";
import { transitionApplicationStatus } from "@/lib/application-status";
import { spawnWorker } from "@/lib/spawn-worker";

export type TriggerApplyResult =
  | { ok: true; runId: string; logPath: string }
  | { ok: false; status: number; error: string };

/**
 * Starts a background Playwright apply run for an application that already
 * has a generated resume. autoSubmit=true fills the form AND clicks the
 * final submit with no pause for review; autoSubmit=false stops before the
 * final submit so a separate confirm call can resume it later.
 */
export async function triggerApplyRun(
  applicationId: string,
  autoSubmit: boolean
): Promise<TriggerApplyResult> {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { documents: true },
  });
  if (!application) {
    return { ok: false, status: 404, error: "Application not found" };
  }

  const hasResume = application.documents.some((d) => d.type === "RESUME");
  if (!hasResume) {
    return { ok: false, status: 400, error: "Generate documents before applying" };
  }

  const alreadyRunning = await prisma.applyRun.findFirst({
    where: { applicationId, status: "RUNNING" },
  });
  if (alreadyRunning) {
    return {
      ok: false,
      status: 409,
      error: "An apply run is already in progress",
    };
  }

  const run = await prisma.applyRun.create({
    data: {
      applicationId,
      status: "RUNNING",
      requiresReview: !autoSubmit,
    },
  });

  await transitionApplicationStatus(applicationId, "APPLYING");

  const { logPath } = await spawnWorker(
    "apply-runner.ts",
    [`--runId=${run.id}`, autoSubmit ? "--autoSubmit" : ""].filter(Boolean),
    `apply-${run.id}`
  );

  return { ok: true, runId: run.id, logPath };
}
