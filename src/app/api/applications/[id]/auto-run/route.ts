import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateDocumentsForApplication } from "@/lib/generate-documents";
import { triggerApplyRun } from "@/lib/trigger-apply";

/**
 * One-click full automation for a single application: generates tailored
 * documents if they don't exist yet, then immediately runs the Easy Apply
 * flow with autoSubmit=true — no pause for review before the final submit.
 * This intentionally skips the confirm step the two-step flow provides;
 * only use it when that risk is acceptable for the listing being applied to.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const application = await prisma.application.findUnique({
    where: { id },
    include: { documents: true },
  });
  if (!application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  const hasResume = application.documents.some((d) => d.type === "RESUME");
  if (!hasResume) {
    const genResult = await generateDocumentsForApplication(id);
    if (!genResult.ok) {
      return NextResponse.json({ error: genResult.error }, { status: genResult.status });
    }
  }

  const applyResult = await triggerApplyRun(id, /* autoSubmit */ true);
  if (!applyResult.ok) {
    return NextResponse.json({ error: applyResult.error }, { status: applyResult.status });
  }

  return NextResponse.json(
    { runId: applyResult.runId, logPath: applyResult.logPath },
    { status: 202 }
  );
}
