import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DocumentViewerPage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = await params;
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    include: { application: { include: { job: true } } },
  });

  if (!document) notFound();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">
            {document.type.replace("_", " ")} · v{document.version}
          </h1>
          <p className="text-sm text-neutral-500">
            {document.application.job.title} at {document.application.job.company}
          </p>
        </div>
        <div className="flex gap-3">
          <a
            href={`/api/documents/${document.id}/download`}
            className="text-sm font-medium text-neutral-900 underline"
          >
            Download PDF
          </a>
          <Link
            href={`/applications/${document.applicationId}`}
            className="text-sm text-neutral-500 underline"
          >
            Back to application
          </Link>
        </div>
      </div>

      <iframe
        src={`/api/documents/${document.id}/download`}
        className="h-[80vh] w-full rounded-md border border-neutral-200 bg-white"
        title="Document preview"
      />
    </div>
  );
}
