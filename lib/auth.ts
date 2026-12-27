import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";
import type { Role } from "@prisma/client";

const AUTH_SECRET = process.env.AUTH_SECRET;
if (!AUTH_SECRET && process.env.NODE_ENV === "production") {
  throw new Error("AUTH_SECRET must be set in production");
}

const SALT_ROUNDS = 12;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export interface SessionPayload {
  userId: string;
  role: Role;
}

export function signSessionToken(payload: SessionPayload): string {
  return jwt.sign(payload, AUTH_SECRET ?? "dev-secret-change-me", { expiresIn: "12h" });
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, AUTH_SECRET ?? "dev-secret-change-me") as SessionPayload;
  } catch {
    return null;
  }
}

// ---------- RBAC ----------

// Role hierarchy: higher number = more privilege
const ROLE_RANK: Record<Role, number> = {
  VIEWER: 0,
  SOC_ANALYST: 1,
  SECURITY_ENGINEER: 2,
  SOC_ADMIN: 3,
  SUPER_ADMIN: 4,
};

export function hasMinimumRole(userRole: Role, required: Role): boolean {
  return ROLE_RANK[userRole] >= ROLE_RANK[required];
}

/**
 * Server-side authorization guard. Always call this in API route handlers —
 * never rely on frontend role checks alone.
 */
export async function requireRole(token: string | undefined, required: Role) {
  if (!token) return { authorized: false as const, status: 401, reason: "No session token" };
  const session = verifySessionToken(token);
  if (!session) return { authorized: false as const, status: 401, reason: "Invalid or expired session" };

  // Check the session hasn't been revoked (logout, password reset) even if
  // the JWT itself is still cryptographically valid.
  const dbSession = await prisma.session.findUnique({ where: { token } });
  if (!dbSession || dbSession.expiresAt < new Date()) {
    return { authorized: false as const, status: 401, reason: "Session revoked or expired" };
  }

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user || !user.isActive) {
    return { authorized: false as const, status: 403, reason: "User inactive or not found" };
  }
  if (!hasMinimumRole(user.role, required)) {
    return { authorized: false as const, status: 403, reason: "Insufficient role" };
  }
  return { authorized: true as const, user };
}

export async function logAudit(params: {
  userId?: string;
  action: string;
  resource?: string;
  ipAddress?: string;
  result: "SUCCESS" | "FAILURE";
}) {
  await prisma.auditLog.create({ data: params });
}
