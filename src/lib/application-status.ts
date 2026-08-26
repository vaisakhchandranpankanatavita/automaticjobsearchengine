import { prisma } from "@/lib/prisma";
import type { ApplicationStatus } from "@prisma/client";

export async function transitionApplicationStatus(
  applicationId: string,
  toStatus: ApplicationStatus,
  note?: string
) {
  const current = await prisma.application.findUniqueOrThrow({
    where: { id: applicationId },
  });

  return prisma.application.update({
    where: { id: applicationId },
    data: {
      status: toStatus,
      appliedAt: toStatus === "APPLIED" ? new Date() : current.appliedAt,
      statusHistory: {
        create: { fromStatus: current.status, toStatus, note },
      },
    },
  });
}
