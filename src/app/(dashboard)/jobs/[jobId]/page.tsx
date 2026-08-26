import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { CreateApplicationButton } from "@/components/jobs/create-application-button";

export const dynamic = "force-dynamic";

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    include: { applications: true },
  });

  if (!job) notFound();

  const existingApplication = job.applications[0];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">{job.title}</h1>
          <p className="text-sm text-neutral-500">
            {job.company}
            {job.location ? ` · ${job.location}` : ""}
          </p>
          <div className="mt-2 flex gap-2">
            {job.easyApply && <Badge variant="success">Easy Apply</Badge>}
            {job.salaryText && <Badge variant="outline">{job.salaryText}</Badge>}
          </div>
        </div>
        {existingApplication ? (
          <Link
            href={`/applications/${existingApplication.id}`}
            className="text-sm font-medium text-neutral-900 underline"
          >
            View application
          </Link>
        ) : (
          <CreateApplicationButton jobId={job.id} />
        )}
      </div>

      <a
        href={job.url}
        target="_blank"
        rel="noreferrer"
        className="text-sm text-neutral-500 underline"
      >
        View original listing on Indeed
      </a>

      <div className="rounded-md border border-neutral-200 bg-white p-4">
        <h2 className="mb-2 text-sm font-semibold text-neutral-900">
          Job description
        </h2>
        <p className="whitespace-pre-wrap text-sm text-neutral-700">
          {job.descriptionRaw || "No description was captured for this listing."}
        </p>
      </div>
    </div>
  );
}
