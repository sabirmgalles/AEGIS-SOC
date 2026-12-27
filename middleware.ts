import { NextRequest, NextResponse } from "next/server";

// Lightweight edge check: is there a session cookie at all?
// Full role verification happens server-side in each API route via requireRole()
// (Prisma can't run on the Edge runtime, so deep RBAC checks live in route handlers.)
const PROTECTED_PREFIXES = ["/dashboard", "/api/incidents", "/api/events", "/api/iocs", "/api/users", "/api/audit"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  if (!isProtected) return NextResponse.next();

  const token = req.cookies.get("sentinel_session")?.value;
  if (!token) {
    if (pathname.startsWith("/api")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
};
