import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const COOKIE_NAME = "family_auth";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Let login page and login API through unconditionally
  if (pathname.startsWith("/login") || pathname.startsWith("/api/login")) {
    return NextResponse.next();
  }

  const secret = process.env.FAMILY_AUTH_SECRET;

  // If FAMILY_AUTH_SECRET is not configured, auth is disabled (local dev)
  if (!secret) return NextResponse.next();

  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (token === secret) return NextResponse.next();

  // Not authenticated — redirect to /login, preserving the original path
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/login";
  loginUrl.searchParams.set("from", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|.*\\.svg$).*)"],
};
