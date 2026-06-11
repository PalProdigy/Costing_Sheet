import { NextResponse } from "next/server";
import { AUTH_SERVER_BASE_URL, CS_SERVICE_URL } from "@/src/lib/auth-config";
import {
  applyAuthCookies,
  getStoredTokens,
  isAccessTokenExpired,
  refreshWithToken,
} from "@/src/lib/auth-server";

type Ctx = { params: Promise<{ path: string[] }> };

function targetUrl(path: string[], search: string): string {
  const joined = path.join("/");
  // users/me → auth server; everything else → CRM service
  if (joined === "users/me") {
    return `${AUTH_SERVER_BASE_URL}/api/${joined}${search}`;
  }
  return `${CS_SERVICE_URL}/${joined}${search}`;
}

async function forward(
  request: Request,
  path: string[],
  method: string,
): Promise<NextResponse> {
  const tokens = await getStoredTokens();
  let accessToken = tokens.accessToken;
  let refreshed = false;
  let refreshedPayload: Awaited<ReturnType<typeof refreshWithToken>> | null =
    null;

  if (
    (!accessToken || isAccessTokenExpired(tokens.expiresAt)) &&
    tokens.refreshToken
  ) {
    refreshedPayload = await refreshWithToken(tokens.refreshToken);
    if (refreshedPayload) {
      accessToken = refreshedPayload.access_token;
      refreshed = true;
    }
  }
  if (!accessToken) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const requestUrl = new URL(request.url);
  const url = targetUrl(path, requestUrl.search);
  const contentType = request.headers.get("content-type");

  const init: RequestInit = {
    method,
    headers: { Authorization: `Bearer ${accessToken}` } as Record<
      string,
      string
    >,
    cache: "no-store",
  };

  if (method !== "GET" && method !== "DELETE") {
    if (contentType)
      (init.headers as Record<string, string>)["Content-Type"] = contentType;
    init.body = await request.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(url, init);
  } catch {
    return NextResponse.json({ error: "Backend unreachable" }, { status: 503 });
  }

  if (upstream.status === 401 && !refreshed && tokens.refreshToken) {
    refreshedPayload = await refreshWithToken(tokens.refreshToken);
    if (refreshedPayload) {
      (init.headers as Record<string, string>).Authorization =
        `Bearer ${refreshedPayload.access_token}`;
      try {
        upstream = await fetch(url, init);
      } catch {
        return NextResponse.json({ error: "Backend unreachable" }, { status: 503 });
      }
      refreshed = true;
    }
  }

  if (upstream.status === 204) {
    const response = new NextResponse(null, { status: 204 });
    if (refreshed && refreshedPayload)
      applyAuthCookies(response, refreshedPayload, tokens.refreshToken);
    return response;
  }

  const upstreamContent =
    upstream.headers.get("content-type") ?? "application/json";
  const contentDisposition = upstream.headers.get("content-disposition");
  const body = await upstream.arrayBuffer();
  const headers: Record<string, string> = { "content-type": upstreamContent };
  if (contentDisposition) headers["content-disposition"] = contentDisposition;
  const response = new NextResponse(body, { status: upstream.status, headers });
  if (refreshed && refreshedPayload)
    applyAuthCookies(response, refreshedPayload, tokens.refreshToken);
  return response;
}

export async function GET(request: Request, ctx: Ctx): Promise<NextResponse> {
  const { path } = await ctx.params;
  return forward(request, path, "GET");
}
export async function POST(request: Request, ctx: Ctx): Promise<NextResponse> {
  const { path } = await ctx.params;
  return forward(request, path, "POST");
}
export async function PUT(request: Request, ctx: Ctx): Promise<NextResponse> {
  const { path } = await ctx.params;
  return forward(request, path, "PUT");
}
export async function DELETE(
  request: Request,
  ctx: Ctx,
): Promise<NextResponse> {
  const { path } = await ctx.params;
  return forward(request, path, "DELETE");
}
