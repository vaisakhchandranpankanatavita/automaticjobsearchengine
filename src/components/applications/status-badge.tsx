import { Badge } from "@/components/ui/badge";
import type { ApplicationStatus, RunStatus } from "@prisma/client";

const statusVariant: Record<
  ApplicationStatus,
  "default" | "secondary" | "outline" | "success" | "warning" | "destructive"
> = {
  NEW: "secondary",
  DOCUMENTS_GENERATED: "outline",
  READY_TO_APPLY: "outline",
  APPLYING: "warning",
  APPLIED: "success",
  FAILED: "destructive",
  NEEDS_REVIEW: "warning",
  INTERVIEWING: "success",
  REJECTED: "destructive",
  OFFER: "success",
  WITHDRAWN: "secondary",
};

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge variant={statusVariant[status]}>{status.replaceAll("_", " ")}</Badge>;
}

const runStatusVariant: Record<
  RunStatus,
  "default" | "secondary" | "outline" | "success" | "warning" | "destructive"
> = {
  RUNNING: "warning",
  SUCCESS: "success",
  FAILED: "destructive",
  NEEDS_REVIEW: "warning",
  CANCELLED: "secondary",
};

export function RunStatusBadge({ status }: { status: RunStatus }) {
  return <Badge variant={runStatusVariant[status]}>{status.replaceAll("_", " ")}</Badge>;
}
