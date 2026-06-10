import { NextResponse } from "next/server";
import { decodeJwtPayload, getStoredTokens, isAccessTokenExpired } from "@/src/lib/auth-server";

export async function GET(): Promise<NextResponse> {
  const tokens = await getStoredTokens();
  const authenticated = Boolean(tokens.accessToken && !isAccessTokenExpired(tokens.expiresAt));
  const payload = decodeJwtPayload(tokens.idToken ?? tokens.accessToken);
  return NextResponse.json({ authenticated, expiresAt: tokens.expiresAt ?? null, claims: payload });
}
