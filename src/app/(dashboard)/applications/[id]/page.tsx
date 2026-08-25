import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ApplicationStatusBadge, RunStatusBadge } from "@/components/applications/status-badge";
import { GenerateDocumentsButton } from "@/components/applications/generate-documents-button";
import { ApplyActions } from "@/components/applications/apply-actions";
import { StatusSelect } from "@/components/applications/status-select";
import { OneClickApplyButton } from "@/components/applications/one-click-apply-button";

export const dynamic = "force-dynamic";

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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

  if (!application) notFound();

  const hasResume = application.documents.some((d) => d.type === "RESUME");
  const latestRun = application.applyRuns[0];
  const latestRunNeedsReview = Boolean(
    latestRun && latestRun.requiresReview && !latestRun.submitted && latestRun.status !== "RUNNING"
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">{application.job.title}</h1>
          <p className="text-sm text-neutral-500">{application.job.company}</p>
          <Link href={`/jobs/${application.job.id}`} className="text-xs text-neutral-500 underline">
            View job listing
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <ApplicationStatusBadge status={application.status} />
          <StatusSelect applicationId={application.id} currentStatus={application.status} />
        </div>
      </div>

      <section className="rounded-md border border-red-200 bg-red-50 p-4">
        <h2 className="mb-1 text-sm font-semibold text-neutral-900">One-click apply</h2>
        <p className="mb-3 text-xs text-neutral-600">
          Generates documents (if missing) and submits this application end-to-end with no
          review step. Use the sections below instead if you want to review before submitting.
        </p>
        <OneClickApplyButton applicationId={application.id} />
      </section>

      <section className="rounded-md border border-neutral-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-neutral-900">Documents</h2>
        <GenerateDocumentsButton applicationId={application.id} />
        <div className="mt-4 flex flex-col gap-2">
          {application.documents.map((doc) => (
            <Link
              key={doc.id}
              href={`/documents/${doc.id}`}
              className="flex items-center justify-between rounded-md border border-neutral-100 px-3 py-2 text-sm hover:border-neutral-300"
            >
              <span>
                {doc.type.replace("_", " ")} · v{doc.version}
              </span>
              <span className="text-xs text-neutral-500">
                {doc.createdAt.toLocaleString()}
              </span>
            </Link>
          ))}
          {application.documents.length === 0 && (
            <p className="text-sm text-neutral-500">No documents generated yet.</p>
          )}
        </div>
      </section>

      <section className="rounded-md border border-neutral-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-neutral-900">Auto-apply</h2>
        <ApplyActions
          applicationId={application.id}
          hasResume={hasResume}
          latestRunNeedsReview={latestRunNeedsReview}
        />

        <div className="mt-4 flex flex-col gap-2">
          {application.applyRuns.map((run) => (
            <div key={run.id} className="rounded-md border border-neutral-100 px-3 py-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium">{run.flowType ?? "unknown flow"}</span>
                <RunStatusBadge status={run.status} />
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                Started {run.startedAt.toLocaleString()}
                {run.finishedAt ? ` · finished ${run.finishedAt.toLocaleString()}` : ""}
              </p>
              {run.errorMessage && (
                <p className="mt-1 text-xs text-amber-700">{run.errorMessage}</p>
              )}
              {run.screenshotPath && (
                <a
                  href={`/api/documents/screenshot?path=${encodeURIComponent(run.screenshotPath)}`}
                  className="mt-1 inline-block text-xs text-neutral-500 underline"
                >
                  View pre-submit screenshot
                </a>
              )}
            </div>
          ))}
          {application.applyRuns.length === 0 && (
            <p className="text-sm text-neutral-500">No apply attempts yet.</p>
          )}
        </div>
      </section>

      <section className="rounded-md border border-neutral-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-neutral-900">Status history</h2>
        <div className="flex flex-col gap-2">
          {application.statusHistory.map((entry) => (
            <div key={entry.id} className="text-sm text-neutral-600">
              <span className="font-medium text-neutral-900">
                {entry.fromStatus ? `${entry.fromStatus.replaceAll("_", " ")} → ` : ""}
                {entry.toStatus.replaceAll("_", " ")}
              </span>
              <span className="ml-2 text-xs text-neutral-400">
                {entry.createdAt.toLocaleString()}
              </span>
              {entry.note && <p className="text-xs text-neutral-500">{entry.note}</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
