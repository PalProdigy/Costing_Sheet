import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  EXPIRES_AT_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from "@/src/lib/auth-config";

// Routes that don't require a session
const PUBLIC_PREFIXES = [
  "/api/auth/",
  "/login/",
  "/_next/",
  "/favicon.ico",
];

export function middleware(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const expiresAt = request.cookies.get(EXPIRES_AT_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  // Token is valid if it exists and hasn't expired (with 30 s buffer)
  const tokenValid =
    Boolean(accessToken) &&
    Boolean(expiresAt) &&
    Date.now() < Number(expiresAt) - 30_000;

  // Allow through if valid token OR if refresh token exists (proxy will refresh)
  if (!tokenValid && !refreshToken) {
    return NextResponse.redirect(new URL("/api/auth/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
