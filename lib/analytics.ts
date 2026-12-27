import { prisma } from "@/lib/prisma";
import { bucketByHour, bucketByDay } from "@/lib/time-buckets";

export interface AnalyticsOverview {
  attacksPerHour: { hour: string; count: number }[];
  attacksPerDay: { day: string; count: number }[];
  incidentsBySeverity: { severity: string; count: number }[];
  topSourceCountries: { country: string; count: number }[];
  topTargetedAssets: { assetName: string; count: number }[];
  topAttackTechniques: { techId: string; name: string; count: number }[];
  iocStatistics: { total: number; active: number; byType: { type: string; count: number }[] };
  detectionPerformance: {
    closedIncidents: number;
    avgResolutionHours: number | null;
    openIncidents: number;
  };
}

export async function getAnalyticsOverview(): Promise<AnalyticsOverview> {
  const now = new Date();

  const [hourlyEvents, dailyEvents, severityGroups, countryGroups, assetEvents, mitreLinks, iocTotal, iocActive, iocByType, closedIncidents, openIncidentCount] =
    await Promise.all([
      prisma.securityEvent.findMany({
        where: { timestamp: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) } },
        select: { timestamp: true },
      }),
      prisma.securityEvent.findMany({
        where: { timestamp: { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } },
        select: { timestamp: true },
      }),
      prisma.incident.groupBy({ by: ["severity"], _count: true }),
      prisma.securityEvent.groupBy({
        by: ["country"],
        where: { country: { not: null } },
        _count: true,
        orderBy: { _count: { country: "desc" } },
        take: 8,
      }),
      prisma.securityEvent.findMany({
        where: { assetId: { not: null } },
        select: { asset: { select: { name: true } } },
      }),
      prisma.incidentMitreTechnique.findMany({ select: { techId: true, technique: { select: { name: true } } } }),
      prisma.ioc.count(),
      prisma.ioc.count({ where: { status: "ACTIVE" } }),
      prisma.ioc.groupBy({ by: ["type"], _count: true }),
      prisma.incident.findMany({
        where: { status: "CLOSED", resolvedAt: { not: null } },
        select: { createdAt: true, resolvedAt: true },
      }),
      prisma.incident.count({ where: { status: { not: "CLOSED" } } }),
    ]);

  const assetCounts = new Map<string, number>();
  for (const e of assetEvents) {
    if (!e.asset) continue;
    assetCounts.set(e.asset.name, (assetCounts.get(e.asset.name) ?? 0) + 1);
  }

  const mitreCounts = new Map<string, { name: string; count: number }>();
  for (const link of mitreLinks) {
    const entry = mitreCounts.get(link.techId) ?? { name: link.technique.name, count: 0 };
    entry.count += 1;
    mitreCounts.set(link.techId, entry);
  }

  const resolutionHours = closedIncidents
    .filter((i) => i.resolvedAt)
    .map((i) => (i.resolvedAt!.getTime() - i.createdAt.getTime()) / (1000 * 60 * 60));
  const avgResolutionHours =
    resolutionHours.length > 0
      ? Math.round((resolutionHours.reduce((a, b) => a + b, 0) / resolutionHours.length) * 10) / 10
      : null;

  return {
    attacksPerHour: bucketByHour(hourlyEvents.map((e) => e.timestamp), 24, now),
    attacksPerDay: bucketByDay(dailyEvents.map((e) => e.timestamp), 7, now),
    incidentsBySeverity: severityGroups.map((g) => ({ severity: g.severity, count: g._count })),
    topSourceCountries: countryGroups.map((g) => ({ country: g.country ?? "Unknown", count: g._count })),
    topTargetedAssets: Array.from(assetCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([assetName, count]) => ({ assetName, count })),
    topAttackTechniques: Array.from(mitreCounts.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 8)
      .map(([techId, v]) => ({ techId, name: v.name, count: v.count })),
    iocStatistics: {
      total: iocTotal,
      active: iocActive,
      byType: iocByType.map((g) => ({ type: g.type, count: g._count })),
    },
    detectionPerformance: {
      closedIncidents: closedIncidents.length,
      avgResolutionHours,
      openIncidents: openIncidentCount,
    },
  };
}
