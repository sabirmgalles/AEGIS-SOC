/**
 * Buckets a list of timestamps into fixed-size hourly (or daily) counts,
 * filling gaps with zero so charts don't show misleading connected lines
 * across hours with no data. Pure function — no DB access — so it's fully
 * unit-testable.
 */
export function bucketByHour(
  timestamps: Date[],
  windowHours: number,
  now: Date = new Date(),
): { hour: string; count: number }[] {
  const buckets = new Map<string, number>();
  const start = new Date(now.getTime() - windowHours * 60 * 60 * 1000);

  // Pre-fill every hour in the window with zero.
  for (let i = 0; i < windowHours; i++) {
    const bucketTime = new Date(start.getTime() + i * 60 * 60 * 1000);
    buckets.set(hourKey(bucketTime), 0);
  }

  for (const ts of timestamps) {
    if (ts < start || ts > now) continue;
    const key = hourKey(ts);
    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([hour, count]) => ({ hour, count }));
}

function hourKey(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:00`;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function bucketByDay(timestamps: Date[], windowDays: number, now: Date = new Date()) {
  const buckets = new Map<string, number>();
  const start = new Date(now.getTime() - windowDays * 24 * 60 * 60 * 1000);

  for (let i = 0; i < windowDays; i++) {
    const bucketTime = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
    buckets.set(dayKey(bucketTime), 0);
  }

  for (const ts of timestamps) {
    if (ts < start || ts > now) continue;
    const key = dayKey(ts);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, count]) => ({ day, count }));
}

function dayKey(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
