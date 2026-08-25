import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { RunStatusBadge } from "@/components/applications/status-badge";

export const dynamic = "force-dynamic";

export default async function RunsPage() {
  const [scrapeRuns, applyRuns] = await Promise.all([
    prisma.scrapeRun.findMany({
      orderBy: { startedAt: "desc" },
      take: 50,
      include: { _count: { select: { jobs: true } } },
    }),
    prisma.applyRun.findMany({
      orderBy: { startedAt: "desc" },
      take: 50,
      include: { application: { include: { job: true } } },
    }),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Automation runs</h1>
        <p className="text-sm text-neutral-500">
          Audit trail for every scrape and auto-apply attempt.
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-neutral-900">Scrape runs</h2>
        <div className="flex flex-col gap-2">
          {scrapeRuns.map((run) => (
            <div key={run.id} className="rounded-md border border-neutral-200 bg-white px-4 py-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium">
                  {run.query}
                  {run.location ? ` · ${run.location}` : ""}
                </span>
                <RunStatusBadge status={run.status} />
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                Started {run.startedAt.toLocaleString()} · {run._count.jobs} new jobs
              </p>
              {run.errorMessage && (
                <p className="mt-1 text-xs text-red-600">{run.errorMessage}</p>
              )}
            </div>
          ))}
          {scrapeRuns.length === 0 && (
            <p className="text-sm text-neutral-500">No scrape runs yet.</p>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-neutral-900">Apply runs</h2>
        <div className="flex flex-col gap-2">
          {applyRuns.map((run) => (
            <Link
              key={run.id}
              href={`/applications/${run.applicationId}`}
              className="block rounded-md border border-neutral-200 bg-white px-4 py-3 text-sm hover:border-neutral-300"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">
                  {run.application.job.title} · {run.application.job.company}
                </span>
                <RunStatusBadge status={run.status} />
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                Started {run.startedAt.toLocaleString()} · {run.flowType ?? "unknown flow"} ·{" "}
                {run.submitted ? "submitted" : "not submitted"}
              </p>
              {run.errorMessage && (
                <p className="mt-1 text-xs text-amber-700">{run.errorMessage}</p>
              )}
            </Link>
          ))}
          {applyRuns.length === 0 && (
            <p className="text-sm text-neutral-500">No apply runs yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
