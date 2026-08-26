import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [scrapeRuns, applyRuns] = await Promise.all([
    prisma.scrapeRun.findMany({
      orderBy: { startedAt: "desc" },
      take: 50,
      include: { _count: { select: { jobs: true } } },
    }),
    prisma.applyRun.findMany({
      orderBy: { startedAt: "desc" },
      take: 50,
      include: { application: { include: { job: true } } },
    }),
  ]);

  return NextResponse.json({ scrapeRuns, applyRuns });
}
