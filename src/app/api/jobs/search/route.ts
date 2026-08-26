import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { spawnWorker } from "@/lib/spawn-worker";

const bodySchema = z.object({
  query: z.string().min(1),
  location: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { query, location } = parsed.data;

  const alreadyRunning = await prisma.scrapeRun.findFirst({
    where: { status: "RUNNING" },
  });
  if (alreadyRunning) {
    return NextResponse.json(
      { error: "A scrape run is already in progress", runId: alreadyRunning.id },
      { status: 409 }
    );
  }

  const run = await prisma.scrapeRun.create({
    data: { query, location, status: "RUNNING" },
  });

  const { logPath } = await spawnWorker(
    "scrape-runner.ts",
    [`--runId=${run.id}`],
    `scrape-${run.id}`
  );

  return NextResponse.json({ runId: run.id, logPath }, { status: 202 });
}
