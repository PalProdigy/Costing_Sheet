"use client";

import { createContext, useContext } from "react";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthUser = {
  id?: string;
  name?: string;
  role?: string;
  roleName?: string;
};

type AuthState = {
  status: AuthStatus;
};

type AuthContextValue = {
  state: AuthState;
  user: AuthUser | null;
  refresh: () => Promise<void>;
};

const fallbackValue: AuthContextValue = {
  state: { status: "authenticated" },
  user: null,
  refresh: async () => {},
};

const AuthContext = createContext<AuthContextValue>(fallbackValue);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return <AuthContext.Provider value={fallbackValue}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
