import { describe, it, expect } from "vitest";
import { isValidTransition, nextValidStates, generateIncidentRef } from "../lib/incident-lifecycle";

describe("incident lifecycle", () => {
  it("allows one-step forward progression", () => {
    expect(isValidTransition("DETECTED", "TRIAGED")).toBe(true);
    expect(isValidTransition("TRIAGED", "INVESTIGATING")).toBe(true);
    expect(isValidTransition("ERADICATED", "RECOVERED")).toBe(true);
  });

  it("rejects skipping steps", () => {
    expect(isValidTransition("DETECTED", "CONTAINED")).toBe(false);
    expect(isValidTransition("TRIAGED", "ERADICATED")).toBe(false);
  });

  it("rejects backward moves except the explicit re-open path", () => {
    expect(isValidTransition("CONTAINED", "TRIAGED")).toBe(false);
    expect(isValidTransition("CONTAINED", "INVESTIGATING")).toBe(true); // re-open allowed
    expect(isValidTransition("DETECTED", "INVESTIGATING")).toBe(false); // too early to re-open
  });

  it("allows closing from any non-terminal state", () => {
    expect(isValidTransition("DETECTED", "CLOSED")).toBe(true);
    expect(isValidTransition("INVESTIGATING", "CLOSED")).toBe(true);
  });

  it("treats CLOSED as terminal", () => {
    expect(isValidTransition("CLOSED", "INVESTIGATING")).toBe(false);
    expect(nextValidStates("CLOSED")).toEqual([]);
  });

  it("generates a padded, year-scoped incident reference", () => {
    expect(generateIncidentRef(42, 2026)).toBe("INC-2026-0042");
    expect(generateIncidentRef(7, 2026)).toBe("INC-2026-0007");
  });
});
