import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, hasMinimumRole } from "../lib/auth";

describe("password hashing", () => {
  it("hashes and verifies correctly", async () => {
    const hash = await hashPassword("Sup3r$ecretPass!");
    expect(hash).not.toBe("Sup3r$ecretPass!");
    expect(await verifyPassword("Sup3r$ecretPass!", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });
});

describe("RBAC role hierarchy", () => {
  it("allows equal or higher roles", () => {
    expect(hasMinimumRole("SOC_ADMIN", "SOC_ANALYST")).toBe(true);
    expect(hasMinimumRole("SOC_ANALYST", "SOC_ANALYST")).toBe(true);
  });

  it("rejects lower roles", () => {
    expect(hasMinimumRole("VIEWER", "SOC_ANALYST")).toBe(false);
    expect(hasMinimumRole("SOC_ANALYST", "SUPER_ADMIN")).toBe(false);
  });
});
