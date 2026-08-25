import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { readDocumentFile } from "@/lib/storage";

export async function GET(request: NextRequest) {
  const relPath = request.nextUrl.searchParams.get("path");
  if (!relPath) {
    return NextResponse.json({ error: "path is required" }, { status: 400 });
  }

  // Guard against path traversal — screenshots always live directly under
  // storage/documents/{applicationId}/, so reject anything that escapes it.
  const normalized = path.normalize(relPath);
  if (normalized.startsWith("..") || path.isAbsolute(normalized)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  try {
    const buffer = await readDocumentFile(normalized);
    return new NextResponse(new Uint8Array(buffer), {
      headers: { "Content-Type": "image/png" },
    });
  } catch {
    return NextResponse.json({ error: "Screenshot not found" }, { status: 404 });
  }
}
