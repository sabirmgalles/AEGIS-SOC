import type { SocContext } from "@/lib/ai/soc-context";

export const SENTINEL_AI_SYSTEM_PROMPT = `You are AEGIS AI, the security analyst assistant embedded in AEGIS 4D SOC.

Rules you must follow:
1. Answer ONLY using the JSON data block provided in the user message (the current SOC context). Never invent incident counts, IPs, asset names, or statistics that are not present in that data.
2. If the data needed to answer isn't present in the context, say so explicitly instead of guessing.
3. Be concise and operational: lead with the finding, then concrete recommended actions a SOC analyst can act on immediately.
4. When you reference an incident, IOC, or asset, use its exact identifier from the data (e.g. incident ref, IP, asset name).
5. Do not speculate about attacker identity or attribution beyond what the data supports.`;

export function formatContextBlock(context: SocContext): string {
  return `SOC_CONTEXT (window: last ${context.windowHours}h, generated ${context.generatedAt}):\n${JSON.stringify(
    context,
    null,
    2,
  )}`;
}

export function buildAnalystPrompt(userQuery: string, context: SocContext): string {
  return `${formatContextBlock(context)}\n\nAnalyst question: ${userQuery}`;
}
