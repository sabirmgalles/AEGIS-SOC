import { describe, it, expect } from "vitest";
import { canAssignRole } from "../lib/admin-validation";

describe("canAssignRole", () => {
  it("allows assigning a role at or below the acting admin's own rank", () => {
    expect(canAssignRole("SOC_ADMIN", "SOC_ANALYST")).toBe(true);
    expect(canAssignRole("SOC_ADMIN", "SOC_ADMIN")).toBe(true);
    expect(canAssignRole("SUPER_ADMIN", "SUPER_ADMIN")).toBe(true);
  });

  it("blocks privilege escalation above the acting admin's own rank", () => {
    expect(canAssignRole("SOC_ADMIN", "SUPER_ADMIN")).toBe(false);
    expect(canAssignRole("SECURITY_ENGINEER", "SOC_ADMIN")).toBe(false);
  });
});
