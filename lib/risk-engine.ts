import type { Severity } from "@prisma/client";

/**
 * AEGIS 4D SOC Risk Scoring Engine
 * Produces a 0-100 score from weighted factors, then maps it to a risk band.
 * This is deterministic and auditable — no randomness, no black box.
 */

const SEVERITY_WEIGHT: Record<Severity, number> = {
  LOW: 10,
  MEDIUM: 30,
  HIGH: 60,
  CRITICAL: 90,
};

export interface RiskFactors {
  severity: Severity;
  assetCriticality: Severity;
  iocConfidence?: number; // 0-100
  attackFrequency24h?: number; // count of similar events in last 24h
  historicalIncidentCount?: number; // prior incidents on this asset/source
  mitreTechniqueWeight?: number; // 0-100, higher = more dangerous technique
}

export type RiskBand = "LOW" | "MODERATE" | "MEDIUM" | "HIGH" | "CRITICAL";

export function bandForScore(score: number): RiskBand {
  if (score <= 20) return "LOW";
  if (score <= 40) return "MODERATE";
  if (score <= 60) return "MEDIUM";
  if (score <= 80) return "HIGH";
  return "CRITICAL";
}

export function calculateRiskScore(factors: RiskFactors): { score: number; band: RiskBand } {
  const severityScore = SEVERITY_WEIGHT[factors.severity];
  const assetScore = SEVERITY_WEIGHT[factors.assetCriticality];
  const confidenceScore = factors.iocConfidence ?? 40;
  const frequencyScore = Math.min((factors.attackFrequency24h ?? 0) * 5, 100);
  const historyScore = Math.min((factors.historicalIncidentCount ?? 0) * 8, 100);
  const mitreScore = factors.mitreTechniqueWeight ?? 40;

  // Weighted combination — weights sum to 1.0
  const weighted =
    severityScore * 0.3 +
    assetScore * 0.2 +
    confidenceScore * 0.15 +
    frequencyScore * 0.15 +
    historyScore * 0.1 +
    mitreScore * 0.1;

  const score = Math.round(Math.min(Math.max(weighted, 0), 100));
  return { score, band: bandForScore(score) };
}
