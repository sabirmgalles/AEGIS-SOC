import { z } from "zod";

export const ROLES = ["SUPER_ADMIN", "SOC_ADMIN", "SOC_ANALYST", "SECURITY_ENGINEER", "VIEWER"] as const;

export const CreateUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).optional(),
  role: z.enum(ROLES).default("VIEWER"),
  // Admin-created accounts start active and unverified; they still get a
  // verification email rather than skipping that check entirely.
});

export const UpdateUserSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.enum(ROLES).optional(),
  isActive: z.boolean().optional(),
});

const ROLE_RANK: Record<(typeof ROLES)[number], number> = {
  VIEWER: 0,
  SOC_ANALYST: 1,
  SECURITY_ENGINEER: 2,
  SOC_ADMIN: 3,
  SUPER_ADMIN: 4,
};

/**
 * An admin can only grant a role at or below their own rank — a SOC_ADMIN
 * cannot mint a SUPER_ADMIN. Prevents horizontal/vertical privilege
 * escalation through the admin API itself.
 */
export function canAssignRole(actingRole: (typeof ROLES)[number], targetRole: (typeof ROLES)[number]): boolean {
  return ROLE_RANK[actingRole] >= ROLE_RANK[targetRole];
}
