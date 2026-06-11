import { NextResponse } from "next/server";
import { decodeJwtPayload, getStoredTokens, isAccessTokenExpired } from "@/src/lib/auth-server";

export async function GET(): Promise<NextResponse> {
  const tokens = await getStoredTokens();
  // Consider authenticated if access token is valid OR a refresh token exists —
  // the proxy route handler will perform the actual refresh on the next API call.
  const hasValidToken = Boolean(tokens.accessToken && !isAccessTokenExpired(tokens.expiresAt));
  const authenticated = hasValidToken || Boolean(tokens.refreshToken);
  const payload = decodeJwtPayload(tokens.idToken ?? tokens.accessToken);
  return NextResponse.json({ authenticated, expiresAt: tokens.expiresAt ?? null, claims: payload });
}
