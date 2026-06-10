export const AUTH_SERVER_BASE_URL =
  process.env.AUTH_SERVER_BASE_URL ?? "http://localhost:8088";

export const CS_SERVICE_URL =
  process.env.CS_SERVICE_URL ?? "http://localhost:8080";

export const OIDC_CLIENT_ID = process.env.OIDC_CLIENT_ID ?? "crm-oidc-client";
export const OIDC_REDIRECT_URI =
  process.env.OIDC_REDIRECT_URI ??
  "http://localhost:3001/login/oauth2/code/oidc-client";
export const OIDC_POST_LOGOUT_REDIRECT_URI =
  process.env.OIDC_POST_LOGOUT_REDIRECT_URI ?? "http://localhost:3001/";
export const OIDC_SCOPE = process.env.OIDC_SCOPE ?? "openid profile";

export const ACCESS_TOKEN_COOKIE = "cs_access_token";
export const REFRESH_TOKEN_COOKIE = "cs_refresh_token";
export const ID_TOKEN_COOKIE = "cs_id_token";
export const EXPIRES_AT_COOKIE = "cs_expires_at";
export const STATE_COOKIE = "cs_oidc_state";
export const VERIFIER_COOKIE = "cs_oidc_verifier";
