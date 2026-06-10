import { NextResponse } from "next/server";
import {
  AUTH_SERVER_BASE_URL,
  OIDC_CLIENT_ID,
  OIDC_POST_LOGOUT_REDIRECT_URI,
} from "@/src/lib/auth-config";
import { clearAuthCookies, getStoredTokens } from "@/src/lib/auth-server";

async function revokeToken(token: string, hint: "access_token" | "refresh_token"): Promise<void> {
  try {
    await fetch(`${AUTH_SERVER_BASE_URL}/oauth2/revoke`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        token,
        token_type_hint: hint,
        client_id: OIDC_CLIENT_ID,
      }).toString(),
      cache: "no-store",
    });
  } catch {
    // best-effort — clear cookies regardless
  }
}

export async function POST(): Promise<NextResponse> {
  const { accessToken, refreshToken, idToken } = await getStoredTokens();

  await Promise.allSettled([
    refreshToken ? revokeToken(refreshToken, "refresh_token") : Promise.resolve(),
    accessToken ? revokeToken(accessToken, "access_token") : Promise.resolve(),
  ]);

  const endSessionUrl = new URL(`${AUTH_SERVER_BASE_URL}/connect/logout`);
  if (idToken) {
    endSessionUrl.searchParams.set("id_token_hint", idToken);
  }
  endSessionUrl.searchParams.set("post_logout_redirect_uri", OIDC_POST_LOGOUT_REDIRECT_URI);
  endSessionUrl.searchParams.set("client_id", OIDC_CLIENT_ID);

  const response = NextResponse.json({
    ok: true,
    logoutUrl: endSessionUrl.toString(),
  });
  clearAuthCookies(response);
  return response;
}
