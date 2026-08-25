import { NextRequest, NextResponse } from "next/server";
import { extractResumeText } from "@/lib/resume-parser";
import { extractProfileFromResumeText } from "@/lib/llm";

export async function POST(request: NextRequest) {
  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  let resumeText: string;
  try {
    resumeText = await extractResumeText(buffer, file.name);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to read file" },
      { status: 400 }
    );
  }

  if (!resumeText.trim()) {
    return NextResponse.json(
      { error: "Couldn't extract any text from that file" },
      { status: 400 }
    );
  }

  try {
    const profile = await extractProfileFromResumeText(resumeText);
    return NextResponse.json({ profile });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to parse resume" },
      { status: 502 }
    );
  }
}
