import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const company = searchParams.get("company") ?? undefined;
  const take = Number(searchParams.get("take") ?? 50);

  const jobs = await prisma.job.findMany({
    where: company ? { company: { contains: company, mode: "insensitive" } } : undefined,
    orderBy: { scrapedAt: "desc" },
    take: Math.min(take, 200),
    include: { applications: { select: { id: true, status: true } } },
  });

  return NextResponse.json({ jobs });
}
