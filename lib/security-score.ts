import { prisma } from "@/lib/prisma";

const SEVERITY_PENALTY_WEIGHT: Record<string, number> = {
  LOW: 1,
  MEDIUM: 2.5,
  HIGH: 5,
  CRITICAL: 9,
};

/**
 * Overall security score: starts at 100, docked by a weighted penalty per
 * open (non-CLOSED) incident, floor at 0. Deliberately simple and auditable —
 * an analyst can reconstruct this number from the incident list by hand.
 */
export async function getSecurityScore(): Promise<number> {
  const severityCounts = await prisma.incident.groupBy({
    by: ["severity"],
    where: { status: { not: "CLOSED" } },
    _count: true,
  });

  const penalty = severityCounts.reduce(
    (sum, row) => sum + SEVERITY_PENALTY_WEIGHT[row.severity] * row._count,
    0,
  );

  return Math.max(100 - penalty, 0);
}
