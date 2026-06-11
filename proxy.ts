import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  EXPIRES_AT_COOKIE,
  REFRESH_TOKEN_COOKIE,
  AUTH_SERVER_BASE_URL,
  OIDC_CLIENT_ID,
  OIDC_REDIRECT_URI,
} from "@/src/lib/auth-config";

const PUBLIC_PATH_PREFIXES = ["/_next", "/favicon.ico", "/public"];
const AUTH_PATH_PREFIXES = ["/api/auth/login", "/login/oauth2/code/oidc-client"];

function isPublicPath(p: string) {
  return PUBLIC_PATH_PREFIXES.some((prefix) => p.startsWith(prefix));
}
function isAuthPath(p: string) {
  return AUTH_PATH_PREFIXES.some((prefix) => p.startsWith(prefix));
}
function isApiPath(p: string) {
  return p.startsWith("/api/");
}

function hasValidAccessToken(request: NextRequest): boolean {
  const token = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!token) return false;
  const expiresAtRaw = request.cookies.get(EXPIRES_AT_COOKIE)?.value;
  if (!expiresAtRaw) return true;
  const expiresAt = Number(expiresAtRaw);
  if (Number.isNaN(expiresAt)) return false;
  return Date.now() < expiresAt - 30_000;
}

async function refreshAccessToken(
  refreshToken: string,
): Promise<{ success: boolean; response?: NextResponse }> {
  try {
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      client_id: OIDC_CLIENT_ID,
      redirect_uri: OIDC_REDIRECT_URI,
      refresh_token: refreshToken,
    });
    const res = await fetch(`${AUTH_SERVER_BASE_URL}/oauth2/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      cache: "no-store",
    });
    if (!res.ok) return { success: false };
    const tokenData = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in: number;
    };
    const response = NextResponse.next();
    const expiresAt = Date.now() + tokenData.expires_in * 1000;
    response.cookies.set(ACCESS_TOKEN_COOKIE, tokenData.access_token, { httpOnly: true, sameSite: "lax", path: "/" });
    response.cookies.set(EXPIRES_AT_COOKIE, String(expiresAt), { httpOnly: true, sameSite: "lax", path: "/" });
    if (tokenData.refresh_token) {
      response.cookies.set(REFRESH_TOKEN_COOKIE, tokenData.refresh_token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 });
    }
    return { success: true, response };
  } catch {
    return { success: false };
  }
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  if (isPublicPath(pathname) || isAuthPath(pathname) || isApiPath(pathname)) {
    return NextResponse.next();
  }
  if (hasValidAccessToken(request)) return NextResponse.next();
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (refreshToken) {
    const { success, response } = await refreshAccessToken(refreshToken);
    if (success && response) return response;
  }
  return NextResponse.redirect(new URL("/api/auth/login", request.url));
}

export const config = {
  matcher: ["/((?!.*\\..*).*)"],
};
