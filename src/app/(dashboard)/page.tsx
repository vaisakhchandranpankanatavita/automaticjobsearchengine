import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApplicationStatusBadge } from "@/components/applications/status-badge";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const [statusCounts, recentApplications, jobCount] = await Promise.all([
    prisma.application.groupBy({ by: ["status"], _count: true }),
    prisma.application.findMany({
      orderBy: { updatedAt: "desc" },
      take: 8,
      include: { job: true },
    }),
    prisma.job.count(),
  ]);

  const countByStatus = Object.fromEntries(
    statusCounts.map((s) => [s.status, s._count])
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Pipeline overview</h1>
        <p className="text-sm text-neutral-500">
          {jobCount} jobs scraped · {recentApplications.length ? "" : "No applications yet — start from "}
          {!recentApplications.length && (
            <Link href="/jobs" className="underline">
              Jobs
            </Link>
          )}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {(
          [
            "NEW",
            "DOCUMENTS_GENERATED",
            "READY_TO_APPLY",
            "APPLYING",
            "APPLIED",
            "NEEDS_REVIEW",
            "INTERVIEWING",
            "OFFER",
            "REJECTED",
            "FAILED",
          ] as const
        ).map((status) => (
          <Card key={status}>
            <CardHeader>
              <CardTitle className="text-xs font-medium text-neutral-500">
                {status.replaceAll("_", " ")}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <span className="text-2xl font-semibold text-neutral-900">
                {countByStatus[status] ?? 0}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-neutral-900">
          Recently updated applications
        </h2>
        <div className="flex flex-col gap-2">
          {recentApplications.map((app) => (
            <Link
              key={app.id}
              href={`/applications/${app.id}`}
              className="flex items-center justify-between rounded-md border border-neutral-200 bg-white px-4 py-3 hover:border-neutral-300"
            >
              <div>
                <p className="text-sm font-medium text-neutral-900">{app.job.title}</p>
                <p className="text-xs text-neutral-500">{app.job.company}</p>
              </div>
              <ApplicationStatusBadge status={app.status} />
            </Link>
          ))}
          {recentApplications.length === 0 && (
            <p className="text-sm text-neutral-500">
              No applications yet. Search for jobs to get started.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
