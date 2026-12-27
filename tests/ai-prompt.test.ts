import { describe, it, expect } from "vitest";
import { formatContextBlock, buildAnalystPrompt, SENTINEL_AI_SYSTEM_PROMPT } from "../lib/ai/prompt";
import type { SocContext } from "../lib/ai/soc-context";

const sampleContext: SocContext = {
  windowHours: 24,
  generatedAt: "2026-08-29T12:00:00.000Z",
  incidents: {
    total: 17,
    bySeverity: { CRITICAL: 3, HIGH: 6, MEDIUM: 8 },
    criticalOpen: [
      { incidentRef: "INC-2026-0042", title: "Credential sweep", status: "INVESTIGATING", createdAt: "2026-08-29T10:00:00.000Z" },
    ],
  },
  topAttackVectors: [{ eventType: "AUTH", count: 40 }],
  topSourceIps: [{ sourceIp: "185.220.101.4", count: 12 }],
  mostTargetedAssets: [{ assetName: "Authentication Server", count: 30 }],
  iocStats: { total: 5, byThreatLevel: { HIGH: 3, MEDIUM: 2 } },
  mitreTopTechniques: [{ techId: "T1110", name: "Brute Force", detections: 12 }],
};

describe("AI analyst prompt building", () => {
  it("embeds the exact context data as JSON, not a paraphrase", () => {
    const block = formatContextBlock(sampleContext);
    expect(block).toContain("INC-2026-0042");
    expect(block).toContain("185.220.101.4");
    expect(block).toContain('"total": 17');
  });

  it("includes both the context and the analyst's question in the prompt", () => {
    const prompt = buildAnalystPrompt("What's our biggest risk right now?", sampleContext);
    expect(prompt).toContain("Analyst question: What's our biggest risk right now?");
    expect(prompt).toContain("Authentication Server");
  });

  it("system prompt forbids inventing data not present in context", () => {
    expect(SENTINEL_AI_SYSTEM_PROMPT).toMatch(/never invent/i);
    expect(SENTINEL_AI_SYSTEM_PROMPT).toMatch(/only using the json data/i);
  });
});
