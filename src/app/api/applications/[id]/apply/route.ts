import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { transitionApplicationStatus } from "@/lib/application-status";
import { spawnWorker } from "@/lib/spawn-worker";

const bodySchema = z.object({ confirm: z.boolean().optional().default(false) });

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { confirm } = parsed.data;

  const application = await prisma.application.findUnique({
    where: { id },
    include: { documents: true },
  });
  if (!application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  const hasResume = application.documents.some((d) => d.type === "RESUME");
  if (!hasResume) {
    return NextResponse.json(
      { error: "Generate documents before applying" },
      { status: 400 }
    );
  }

  const alreadyRunning = await prisma.applyRun.findFirst({
    where: { applicationId: id, status: "RUNNING" },
  });
  if (alreadyRunning) {
    return NextResponse.json(
      { error: "An apply run is already in progress", runId: alreadyRunning.id },
      { status: 409 }
    );
  }

  const run = await prisma.applyRun.create({
    data: {
      applicationId: id,
      status: "RUNNING",
      requiresReview: !confirm,
    },
  });

  await transitionApplicationStatus(id, "APPLYING");

  const { logPath } = await spawnWorker(
    "apply-runner.ts",
    [`--runId=${run.id}`, confirm ? "--autoSubmit" : ""].filter(Boolean),
    `apply-${run.id}`
  );

  return NextResponse.json({ runId: run.id, logPath }, { status: 202 });
}
