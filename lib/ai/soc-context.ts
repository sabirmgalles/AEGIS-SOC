import { prisma } from "@/lib/prisma";

export interface SocContext {
  windowHours: number;
  generatedAt: string;
  incidents: {
    total: number;
    bySeverity: Record<string, number>;
    criticalOpen: { incidentRef: string; title: string; status: string; createdAt: string }[];
  };
  topAttackVectors: { eventType: string; count: number }[];
  topSourceIps: { sourceIp: string; count: number }[];
  mostTargetedAssets: { assetName: string; count: number }[];
  iocStats: { total: number; byThreatLevel: Record<string, number> };
  mitreTopTechniques: { techId: string; name: string; detections: number }[];
}

/**
 * Pulls exactly the data the AI analyst is allowed to reason over. This is
 * the ONLY source of "facts" handed to the model — the system prompt in
 * app/api/ai/analyze/route.ts instructs it to answer strictly from this
 * object and say so when something isn't covered by it, rather than
 * inventing figures.
 */
export async function buildSocContext(windowHours = 24): Promise<SocContext> {
  const since = new Date(Date.now() - windowHours * 60 * 60 * 1000);

  const [incidentSeverity, criticalOpen, events, iocSeverity, mitreLinks] = await Promise.all([
    prisma.incident.groupBy({ by: ["severity"], where: { createdAt: { gte: since } }, _count: true }),
    prisma.incident.findMany({
      where: { severity: "CRITICAL", status: { not: "CLOSED" } },
      select: { incidentRef: true, title: true, status: true, createdAt: true },
      take: 10,
      orderBy: { createdAt: "desc" },
    }),
    prisma.securityEvent.findMany({
      where: { timestamp: { gte: since } },
      select: { eventType: true, sourceIp: true, assetId: true, asset: { select: { name: true } } },
    }),
    prisma.ioc.groupBy({ by: ["threatLevel"], where: { status: "ACTIVE" }, _count: true }),
    prisma.incidentMitreTechnique.findMany({
      where: { incident: { createdAt: { gte: since } } },
      select: { techId: true, technique: { select: { name: true } } },
    }),
  ]);

  const countBy = <T extends string>(items: T[]): Record<T, number> =>
    items.reduce((acc, key) => ({ ...acc, [key]: (acc[key] ?? 0) + 1 }), {} as Record<T, number>);

  const eventTypeCounts = countBy(events.map((e) => e.eventType));
  const sourceIpCounts = countBy(events.map((e) => e.sourceIp));
  const assetCounts = countBy(events.filter((e) => e.asset).map((e) => e.asset!.name));
  const mitreCounts = mitreLinks.reduce<Record<string, { name: string; count: number }>>((acc, l) => {
    acc[l.techId] ??= { name: l.technique.name, count: 0 };
    acc[l.techId].count += 1;
    return acc;
  }, {});

  const topN = (record: Record<string, number>, n: number) =>
    Object.entries(record)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([key, count]) => ({ key, count }));

  return {
    windowHours,
    generatedAt: new Date().toISOString(),
    incidents: {
      total: incidentSeverity.reduce((s, r) => s + r._count, 0),
      bySeverity: Object.fromEntries(incidentSeverity.map((r) => [r.severity, r._count])),
      criticalOpen: criticalOpen.map((i) => ({
        incidentRef: i.incidentRef,
        title: i.title,
        status: i.status,
        createdAt: i.createdAt.toISOString(),
      })),
    },
    topAttackVectors: topN(eventTypeCounts, 5).map((x) => ({ eventType: x.key, count: x.count })),
    topSourceIps: topN(sourceIpCounts, 5).map((x) => ({ sourceIp: x.key, count: x.count })),
    mostTargetedAssets: topN(assetCounts, 5).map((x) => ({ assetName: x.key, count: x.count })),
    iocStats: {
      total: iocSeverity.reduce((s, r) => s + r._count, 0),
      byThreatLevel: Object.fromEntries(iocSeverity.map((r) => [r.threatLevel, r._count])),
    },
    mitreTopTechniques: Object.entries(mitreCounts)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5)
      .map(([techId, v]) => ({ techId, name: v.name, detections: v.count })),
  };
}
