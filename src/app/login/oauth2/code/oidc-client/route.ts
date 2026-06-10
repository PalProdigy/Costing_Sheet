import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  AUTH_SERVER_BASE_URL,
  OIDC_CLIENT_ID,
  OIDC_REDIRECT_URI,
  STATE_COOKIE,
  VERIFIER_COOKIE,
} from "@/src/lib/auth-config";
import { applyAuthCookies, clearAuthCookies, type TokenResponse } from "@/src/lib/auth-server";

function errorRedirect(message: string): NextResponse {
  return NextResponse.redirect(new URL(`/?authError=${encodeURIComponent(message)}`, OIDC_REDIRECT_URI));
}

export async function GET(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state) return errorRedirect("Missing authorization code or state.");

  const store = await cookies();
  const expectedState = store.get(STATE_COOKIE)?.value;
  const codeVerifier = store.get(VERIFIER_COOKIE)?.value;
  if (!expectedState || state !== expectedState) return errorRedirect("State validation failed.");
  if (!codeVerifier) return errorRedirect("Missing PKCE code verifier.");

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: OIDC_CLIENT_ID,
    code,
    code_verifier: codeVerifier,
    redirect_uri: OIDC_REDIRECT_URI,
  });
  let tokenRes: Response;
  try {
    tokenRes = await fetch(`${AUTH_SERVER_BASE_URL}/oauth2/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      cache: "no-store",
    });
  } catch {
    return errorRedirect("Could not reach authorization server.");
  }
  if (!tokenRes.ok) return errorRedirect("Token exchange failed.");

  const tokenData = (await tokenRes.json()) as TokenResponse;
  const response = NextResponse.redirect(new URL("/", OIDC_REDIRECT_URI));
  clearAuthCookies(response);
  applyAuthCookies(response, tokenData);
  return response;
}
