import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { triggerApplyRun } from "@/lib/trigger-apply";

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

  const result = await triggerApplyRun(id, parsed.data.confirm);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ runId: result.runId, logPath: result.logPath }, { status: 202 });
}
