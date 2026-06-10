import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  AUTH_SERVER_BASE_URL,
  EXPIRES_AT_COOKIE,
  ID_TOKEN_COOKIE,
  OIDC_CLIENT_ID,
  OIDC_REDIRECT_URI,
  REFRESH_TOKEN_COOKIE,
  STATE_COOKIE,
  VERIFIER_COOKIE,
} from "./auth-config";

export type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  expires_in: number;
  scope?: string;
  token_type: string;
};

type StoredTokens = {
  accessToken?: string;
  refreshToken?: string;
  idToken?: string;
  expiresAt?: number;
};

export async function getStoredTokens(): Promise<StoredTokens> {
  const store = await cookies();
  const expiresAtRaw = store.get(EXPIRES_AT_COOKIE)?.value;
  return {
    accessToken: store.get(ACCESS_TOKEN_COOKIE)?.value,
    refreshToken: store.get(REFRESH_TOKEN_COOKIE)?.value,
    idToken: store.get(ID_TOKEN_COOKIE)?.value,
    expiresAt: expiresAtRaw ? Number(expiresAtRaw) : undefined,
  };
}

export function isAccessTokenExpired(expiresAt?: number): boolean {
  if (!expiresAt) return true;
  return Date.now() >= expiresAt - 30_000;
}

export async function refreshWithToken(
  refreshToken: string,
): Promise<TokenResponse | null> {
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
  if (!res.ok) return null;
  return (await res.json()) as TokenResponse;
}

export function applyAuthCookies(
  response: NextResponse,
  token: TokenResponse,
  previousRefreshToken?: string,
): void {
  const expiresAt = Date.now() + token.expires_in * 1000;
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set(ACCESS_TOKEN_COOKIE, token.access_token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
  });
  response.cookies.set(EXPIRES_AT_COOKIE, String(expiresAt), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, token.refresh_token ?? previousRefreshToken ?? "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure,
  });
  if (token.id_token) {
    response.cookies.set(ID_TOKEN_COOKIE, token.id_token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure,
    });
  }
}

export function clearAuthCookies(response: NextResponse): void {
  response.cookies.delete(ACCESS_TOKEN_COOKIE);
  response.cookies.delete(REFRESH_TOKEN_COOKIE);
  response.cookies.delete(ID_TOKEN_COOKIE);
  response.cookies.delete(EXPIRES_AT_COOKIE);
  response.cookies.delete(STATE_COOKIE);
  response.cookies.delete(VERIFIER_COOKIE);
}

export function decodeJwtPayload(token?: string): Record<string, unknown> | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length < 2) return null;
  const payload = parts[1];
  const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  try {
    const json = Buffer.from(normalized + padding, "base64").toString("utf8");
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}
