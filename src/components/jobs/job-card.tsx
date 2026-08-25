import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export interface JobCardData {
  id: string;
  title: string;
  company: string;
  location: string | null;
  salaryText: string | null;
  easyApply: boolean;
  scrapedAt: Date;
  applications: { id: string; status: string }[];
}

export function JobCard({ job }: { job: JobCardData }) {
  return (
    <Link href={`/jobs/${job.id}`}>
      <Card className="transition-colors hover:border-neutral-300">
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <div>
              <CardTitle>{job.title}</CardTitle>
              <CardDescription>
                {job.company}
                {job.location ? ` · ${job.location}` : ""}
              </CardDescription>
            </div>
            {job.easyApply && <Badge variant="success">Easy Apply</Badge>}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2">
            {job.salaryText && (
              <span className="text-xs text-neutral-500">{job.salaryText}</span>
            )}
            {job.applications.length > 0 && (
              <Badge variant="outline">Application started</Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
