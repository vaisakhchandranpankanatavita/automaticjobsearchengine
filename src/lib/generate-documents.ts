import { prisma } from "@/lib/prisma";
import { transitionApplicationStatus } from "@/lib/application-status";
import { generateTailoredResume, generateTailoredCoverLetter } from "@/lib/llm";
import { renderPdfBuffer } from "@/lib/pdf";
import { documentRelativePath, saveDocumentFile } from "@/lib/storage";
import { ResumePDF } from "@/server/documents/templates/ResumePDF";
import { CoverLetterPDF } from "@/server/documents/templates/CoverLetterPDF";
import type { Application, Document } from "@prisma/client";

export type GenerateDocumentsResult =
  | { ok: true; application: Application; documents: Document[] }
  | { ok: false; status: number; error: string };

/**
 * Generates a tailored resume + cover letter for one application, renders
 * them to PDF, and stores them as new Document versions. Shared by the
 * dedicated "Generate documents" route and the one-click auto-apply flow.
 */
export async function generateDocumentsForApplication(
  applicationId: string
): Promise<GenerateDocumentsResult> {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { job: true, documents: true },
  });
  if (!application) {
    return { ok: false, status: 404, error: "Application not found" };
  }

  const profile = await prisma.masterResumeProfile.findFirst();
  if (!profile) {
    return {
      ok: false,
      status: 400,
      error: "No master resume profile set up yet — fill out /profile first",
    };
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
    return {
      ok: false,
      status: 502,
      error: error instanceof Error ? error.message : "Document generation failed",
    };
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

  return {
    ok: true,
    application: updated,
    documents: [resumeDoc, coverLetterDoc],
  };
}

