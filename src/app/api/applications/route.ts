import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") ?? undefined;

  const applications = await prisma.application.findMany({
    where: status ? { status: status as never } : undefined,
    orderBy: { updatedAt: "desc" },
    include: { job: true, documents: true },
  });

  return NextResponse.json({ applications });
}

const createSchema = z.object({ jobId: z.string().min(1) });

export async function POST(request: NextRequest) {
  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const job = await prisma.job.findUnique({ where: { id: parsed.data.jobId } });
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const existing = await prisma.application.findFirst({
    where: { jobId: job.id },
  });
  if (existing) {
    return NextResponse.json({ application: existing }, { status: 200 });
  }

  const application = await prisma.application.create({
    data: {
      jobId: job.id,
      status: "NEW",
      statusHistory: { create: { toStatus: "NEW" } },
    },
    include: { job: true, documents: true },
  });

  return NextResponse.json({ application }, { status: 201 });
}
