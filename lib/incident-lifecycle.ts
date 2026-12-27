import type { IncidentStatus } from "@prisma/client";

/**
 * AEGIS 4D SOC incident lifecycle:
 * DETECTED -> TRIAGED -> INVESTIGATING -> CONTAINED -> ERADICATED -> RECOVERED -> CLOSED
 *
 * Rules:
 * - Forward progression only, one step at a time (no skipping TRIAGED to CONTAINED).
 * - Any non-CLOSED state can jump directly back to INVESTIGATING (re-opened
 *   after new evidence) or forward to CLOSED (false positive / no further action).
 * - CLOSED is terminal — reopening requires creating a new linked incident,
 *   not mutating history.
 */
const FORWARD_ORDER: IncidentStatus[] = [
  "DETECTED",
  "TRIAGED",
  "INVESTIGATING",
  "CONTAINED",
  "ERADICATED",
  "RECOVERED",
  "CLOSED",
];

export function isValidTransition(from: IncidentStatus, to: IncidentStatus): boolean {
  if (from === to) return false;
  if (from === "CLOSED") return false; // terminal state

  const fromIdx = FORWARD_ORDER.indexOf(from);
  const toIdx = FORWARD_ORDER.indexOf(to);

  // One-step forward progression
  if (toIdx === fromIdx + 1) return true;

  // Explicit escape hatches
  if (to === "CLOSED") return true; // can close from any non-terminal state (e.g. false positive)
  if (to === "INVESTIGATING" && fromIdx >= FORWARD_ORDER.indexOf("TRIAGED")) return true; // re-open

  return false;
}

export function nextValidStates(from: IncidentStatus): IncidentStatus[] {
  return FORWARD_ORDER.filter((s) => isValidTransition(from, s));
}

export function generateIncidentRef(sequence: number, year = new Date().getFullYear()): string {
  return `INC-${year}-${String(sequence).padStart(4, "0")}`;
}
