import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ApplicationStatusBadge } from "@/components/applications/status-badge";

export const dynamic = "force-dynamic";

export default async function ApplicationsPage() {
  const applications = await prisma.application.findMany({
    orderBy: { updatedAt: "desc" },
    include: { job: true, documents: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Applications</h1>
        <p className="text-sm text-neutral-500">Track every application through the pipeline.</p>
      </div>

      <div className="overflow-hidden rounded-md border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
            <tr>
              <th className="px-4 py-2 font-medium">Job</th>
              <th className="px-4 py-2 font-medium">Company</th>
              <th className="px-4 py-2 font-medium">Documents</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Updated</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => (
              <tr key={app.id} className="border-b border-neutral-100 last:border-0">
                <td className="px-4 py-3">
                  <Link href={`/applications/${app.id}`} className="font-medium text-neutral-900 hover:underline">
                    {app.job.title}
                  </Link>
                </td>
                <td className="px-4 py-3 text-neutral-600">{app.job.company}</td>
                <td className="px-4 py-3 text-neutral-600">{app.documents.length}</td>
                <td className="px-4 py-3">
                  <ApplicationStatusBadge status={app.status} />
                </td>
                <td className="px-4 py-3 text-neutral-500">
                  {app.updatedAt.toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {applications.length === 0 && (
          <p className="px-4 py-6 text-sm text-neutral-500">
            No applications yet — create one from a job&apos;s detail page.
          </p>
        )}
      </div>
    </div>
  );
}
