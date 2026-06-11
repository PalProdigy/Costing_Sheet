"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthUser = {
  id?: string;
  name?: string;
  email?: string;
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

// Fix Bug 3: default status must be "loading", NOT "authenticated"
const AuthContext = createContext<AuthContextValue>({
  state: { status: "loading" },
  user: null,
  refresh: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: "loading" });
  const [user, setUser] = useState<AuthUser | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session");
      if (!res.ok) {
        setState({ status: "unauthenticated" });
        setUser(null);
        return;
      }
      const data = (await res.json()) as { authenticated: boolean };
      if (!data.authenticated) {
        setState({ status: "unauthenticated" });
        setUser(null);
        return;
      }
      const meRes = await fetch("/api/proxy/users/me");
      if (meRes.status === 401) {
        setState({ status: "unauthenticated" });
        setUser(null);
        return;
      }
      if (meRes.ok) {
        const me = (await meRes.json()) as {
          id: string;
          name: string;
          email: string;
          roleId: string;
          roleName: string;
        };
        setUser({
          id: me.id,
          name: me.name,
          email: me.email,
          role: me.roleId,
          roleName: me.roleName,
        });
      }
      setState({ status: "authenticated" });
    } catch {
      setState({ status: "unauthenticated" });
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <AuthContext.Provider value={{ state, user, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
