import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { transitionApplicationStatus } from "@/lib/application-status";
import { generateTailoredResume, generateTailoredCoverLetter } from "@/lib/llm";
import { renderPdfBuffer } from "@/lib/pdf";
import { documentRelativePath, saveDocumentFile } from "@/lib/storage";
import { ResumePDF } from "@/server/documents/templates/ResumePDF";
import { CoverLetterPDF } from "@/server/documents/templates/CoverLetterPDF";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const application = await prisma.application.findUnique({
    where: { id },
    include: { job: true, documents: true },
  });
  if (!application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  const profile = await prisma.masterResumeProfile.findFirst();
  if (!profile) {
    return NextResponse.json(
      { error: "No master resume profile set up yet — fill out /profile first" },
      { status: 400 }
    );
  }

  const jobInput = {
    title: application.job.title,
    company: application.job.company,
    descriptionRaw: application.job.descriptionRaw,
  };

  let resumeContent;
  let coverLetterContent;
  try {
    [resumeContent, coverLetterContent] = await Promise.all([
      generateTailoredResume(profile, jobInput),
      generateTailoredCoverLetter(profile, jobInput),
    ]);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Document generation failed" },
      { status: 502 }
    );
  }

  const resumeVersion =
    application.documents.filter((d) => d.type === "RESUME").length + 1;
  const coverLetterVersion =
    application.documents.filter((d) => d.type === "COVER_LETTER").length + 1;

  const resumeBuffer = await renderPdfBuffer(ResumePDF({ content: resumeContent }));
  const resumePath = documentRelativePath(
    application.id,
    `resume-v${resumeVersion}.pdf`
  );
  await saveDocumentFile(resumePath, resumeBuffer);

  const coverLetterBuffer = await renderPdfBuffer(
    CoverLetterPDF({ content: coverLetterContent })
  );
  const coverLetterPath = documentRelativePath(
    application.id,
    `cover-letter-v${coverLetterVersion}.pdf`
  );
  await saveDocumentFile(coverLetterPath, coverLetterBuffer);

  const [resumeDoc, coverLetterDoc] = await prisma.$transaction([
    prisma.document.create({
      data: {
        applicationId: application.id,
        type: "RESUME",
        filePath: resumePath,
        contentText: JSON.stringify(resumeContent),
        version: resumeVersion,
      },
    }),
    prisma.document.create({
      data: {
        applicationId: application.id,
        type: "COVER_LETTER",
        filePath: coverLetterPath,
        contentText: JSON.stringify(coverLetterContent),
        version: coverLetterVersion,
      },
    }),
  ]);

  const updated = await transitionApplicationStatus(
    application.id,
    "DOCUMENTS_GENERATED"
  );

  return NextResponse.json({
    application: updated,
    documents: [resumeDoc, coverLetterDoc],
  });
}
