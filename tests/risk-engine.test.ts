import { describe, it, expect } from "vitest";
import { calculateRiskScore, bandForScore } from "../lib/risk-engine";

describe("risk engine", () => {
  it("scores a low-severity, low-criticality event as LOW/MODERATE", () => {
    const { score, band } = calculateRiskScore({
      severity: "LOW",
      assetCriticality: "LOW",
      iocConfidence: 10,
    });
    expect(score).toBeLessThan(41);
    expect(["LOW", "MODERATE"]).toContain(band);
  });

  it("scores a critical event on a critical asset with high confidence as CRITICAL", () => {
    const { score, band } = calculateRiskScore({
      severity: "CRITICAL",
      assetCriticality: "CRITICAL",
      iocConfidence: 95,
      attackFrequency24h: 20,
      historicalIncidentCount: 5,
      mitreTechniqueWeight: 90,
    });
    expect(score).toBeGreaterThan(80);
    expect(band).toBe("CRITICAL");
  });

  it("band boundaries match spec", () => {
    expect(bandForScore(20)).toBe("LOW");
    expect(bandForScore(21)).toBe("MODERATE");
    expect(bandForScore(40)).toBe("MODERATE");
    expect(bandForScore(41)).toBe("MEDIUM");
    expect(bandForScore(61)).toBe("HIGH");
    expect(bandForScore(81)).toBe("CRITICAL");
  });
});
