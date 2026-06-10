import { AUTH_SERVER_BASE_URL } from "@/src/lib/auth-config";
import {
  decodeJwtPayload,
  getStoredTokens,
  isAccessTokenExpired,
} from "@/src/lib/auth-server";

export type SessionResponse = {
  authenticated: boolean;
  expiresAt: number | null;
  claims: Record<string, unknown> | null;
};

export type CurrentUserResponse = {
  id: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  permissions: Array<{
    id: string;
    key: string;
    action: string;
    resourceId: string;
    resourceName: string;
    createdAt: string;
  }>;
  active: boolean;
  deleted: boolean;
  createdAt: string;
};

export async function getServerAuthContext(): Promise<{
  session: SessionResponse;
  currentUser: CurrentUserResponse | null;
}> {
  const tokens = await getStoredTokens();
  const session: SessionResponse = {
    authenticated: Boolean(tokens.accessToken && !isAccessTokenExpired(tokens.expiresAt)),
    expiresAt: tokens.expiresAt ?? null,
    claims: decodeJwtPayload(tokens.idToken ?? tokens.accessToken),
  };

  if (!session.authenticated || !tokens.accessToken) {
    return { session, currentUser: null };
  }

  let currentUser: CurrentUserResponse | null = null;
  try {
    const meRes = await fetch(`${AUTH_SERVER_BASE_URL}/api/users/me`, {
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
      cache: "no-store",
    });
    if (meRes.ok) currentUser = (await meRes.json()) as CurrentUserResponse;
  } catch {
    // auth server unreachable — layout renders with empty permissions
  }
  return { session, currentUser };
}
