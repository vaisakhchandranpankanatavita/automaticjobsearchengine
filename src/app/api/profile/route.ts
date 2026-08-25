import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const profile = await prisma.masterResumeProfile.findFirst();
  return NextResponse.json({ profile });
}

const profileSchema = z.object({
  fullName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  location: z.string().optional(),
  summary: z.string().optional(),
  skills: z.array(z.string()).default([]),
  experienceJson: z.custom<Prisma.InputJsonValue>(),
  educationJson: z.custom<Prisma.InputJsonValue>(),
  linksJson: z.custom<Prisma.InputJsonValue>().optional(),
});

export async function PUT(request: NextRequest) {
  const parsed = profileSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const existing = await prisma.masterResumeProfile.findFirst();
  const profile = existing
    ? await prisma.masterResumeProfile.update({
        where: { id: existing.id },
        data: parsed.data,
      })
    : await prisma.masterResumeProfile.create({ data: parsed.data });

  return NextResponse.json({ profile });
}
