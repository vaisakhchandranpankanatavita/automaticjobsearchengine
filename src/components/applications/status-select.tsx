"use client";

import { useRouter } from "next/navigation";
import type { ApplicationStatus } from "@prisma/client";

const allStatuses: ApplicationStatus[] = [
  "NEW",
  "DOCUMENTS_GENERATED",
  "READY_TO_APPLY",
  "APPLYING",
  "APPLIED",
  "NEEDS_REVIEW",
  "INTERVIEWING",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
  "FAILED",
];

export function StatusSelect({
  applicationId,
  currentStatus,
}: {
  applicationId: string;
  currentStatus: ApplicationStatus;
}) {
  const router = useRouter();

  async function handleChange(status: ApplicationStatus) {
    await fetch(`/api/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    router.refresh();
  }

  return (
    <select
      value={currentStatus}
      onChange={(e) => handleChange(e.target.value as ApplicationStatus)}
      className="h-9 rounded-md border border-neutral-300 bg-white px-2 text-sm text-neutral-900"
    >
      {allStatuses.map((status) => (
        <option key={status} value={status}>
          {status.replaceAll("_", " ")}
        </option>
      ))}
    </select>
  );
}
