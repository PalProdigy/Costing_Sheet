import { NextResponse } from "next/server";
import {
  AUTH_SERVER_BASE_URL,
  OIDC_CLIENT_ID,
  OIDC_REDIRECT_URI,
  OIDC_SCOPE,
  STATE_COOKIE,
  VERIFIER_COOKIE,
} from "@/src/lib/auth-config";

function base64UrlEncode(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64")
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function createPkceChallenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return base64UrlEncode(new Uint8Array(digest));
}

function randomString(size = 32): string {
  return base64UrlEncode(crypto.getRandomValues(new Uint8Array(size)));
}

export async function GET(request: Request): Promise<NextResponse> {
  const requestUrl = new URL(request.url);
  const prompt = requestUrl.searchParams.get("prompt");

  const state = randomString(24);
  const codeVerifier = randomString(64);
  const codeChallenge = await createPkceChallenge(codeVerifier);

  const authorizeUrl = new URL(`${AUTH_SERVER_BASE_URL}/oauth2/authorize`);
  authorizeUrl.searchParams.set("client_id", OIDC_CLIENT_ID);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("scope", OIDC_SCOPE);
  authorizeUrl.searchParams.set("redirect_uri", OIDC_REDIRECT_URI);
  authorizeUrl.searchParams.set("code_challenge", codeChallenge);
  authorizeUrl.searchParams.set("code_challenge_method", "S256");
  authorizeUrl.searchParams.set("state", state);
  if (prompt) authorizeUrl.searchParams.set("prompt", prompt);

  const secure = process.env.NODE_ENV === "production";
  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set(STATE_COOKIE, state, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 10, secure });
  response.cookies.set(VERIFIER_COOKIE, codeVerifier, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 10, secure });
  return response;
}
