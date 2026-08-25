import { NextResponse } from "next/server";
import { generateDocumentsForApplication } from "@/lib/generate-documents";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const result = await generateDocumentsForApplication(id);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    application: result.application,
    documents: result.documents,
  });
}
