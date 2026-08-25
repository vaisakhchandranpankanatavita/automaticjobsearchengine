import { prisma } from "@/lib/prisma";
import { JobSearchForm } from "@/components/jobs/job-search-form";
import { JobCard } from "@/components/jobs/job-card";

export const dynamic = "force-dynamic";

export default async function JobsPage() {
  const jobs = await prisma.job.findMany({
    orderBy: { scrapedAt: "desc" },
    take: 100,
    include: { applications: { select: { id: true, status: true } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Jobs</h1>
        <p className="text-sm text-neutral-500">
          Search Indeed for new listings. Runs happen in the background via Playwright.
        </p>
      </div>

      <JobSearchForm />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {jobs.map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
      </div>

      {jobs.length === 0 && (
        <p className="text-sm text-neutral-500">
          No jobs yet. Run a search above to populate this list.
        </p>
      )}
    </div>
  );
}
