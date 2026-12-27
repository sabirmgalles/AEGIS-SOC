import { describe, it, expect } from "vitest";
import { bucketByHour, bucketByDay } from "../lib/time-buckets";

describe("bucketByHour", () => {
  const now = new Date("2026-08-29T15:00:00.000Z");

  it("fills every hour in the window, including zero-count hours", () => {
    const result = bucketByHour([], 3, now);
    expect(result).toHaveLength(3);
    expect(result.every((b) => b.count === 0)).toBe(true);
  });

  it("counts timestamps into the correct hour bucket", () => {
    const timestamps = [
      new Date("2026-08-29T14:10:00.000Z"),
      new Date("2026-08-29T14:45:00.000Z"),
      new Date("2026-08-29T13:05:00.000Z"),
    ];
    const result = bucketByHour(timestamps, 3, now);
    const hour14 = result.find((b) => b.hour === "2026-08-29T14:00");
    const hour13 = result.find((b) => b.hour === "2026-08-29T13:00");
    expect(hour14?.count).toBe(2);
    expect(hour13?.count).toBe(1);
  });

  it("ignores timestamps outside the window", () => {
    const tooOld = new Date("2026-08-29T01:00:00.000Z");
    const result = bucketByHour([tooOld], 3, now);
    expect(result.reduce((sum, b) => sum + b.count, 0)).toBe(0);
  });
});

describe("bucketByDay", () => {
  const now = new Date("2026-08-29T15:00:00.000Z");

  it("produces one bucket per day in the window", () => {
    const result = bucketByDay([], 7, now);
    expect(result).toHaveLength(7);
  });

  it("groups same-day timestamps together", () => {
    const timestamps = [
      new Date("2026-08-28T02:00:00.000Z"),
      new Date("2026-08-28T20:00:00.000Z"),
    ];
    const result = bucketByDay(timestamps, 7, now);
    const day = result.find((b) => b.day === "2026-08-28");
    expect(day?.count).toBe(2);
  });
});
