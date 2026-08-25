import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { transitionApplicationStatus } from "@/lib/application-status";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const application = await prisma.application.findUnique({
    where: { id },
    include: {
      job: true,
      documents: { orderBy: { createdAt: "desc" } },
      applyRuns: { orderBy: { startedAt: "desc" } },
      statusHistory: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }
  return NextResponse.json({ application });
}

const patchSchema = z.object({
  status: z.enum([
    "NEW",
    "DOCUMENTS_GENERATED",
    "READY_TO_APPLY",
    "APPLYING",
    "APPLIED",
    "FAILED",
    "NEEDS_REVIEW",
    "INTERVIEWING",
    "REJECTED",
    "OFFER",
    "WITHDRAWN",
  ]),
  note: z.string().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const application = await transitionApplicationStatus(
    id,
    parsed.data.status,
    parsed.data.note
  );
  return NextResponse.json({ application });
}
