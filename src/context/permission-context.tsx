"use client";

import { createContext, useContext, type ReactNode } from "react";
import { hasPermission as checkPermission, hasAnyPermission as checkAny } from "@/src/lib/permissions";

type PermissionContextValue = {
  permissions: string[];
  hasPermission: (key: string) => boolean;
  hasAnyPermission: (...keys: string[]) => boolean;
};

const PermissionContext = createContext<PermissionContextValue>({
  permissions: [],
  hasPermission: () => false,
  hasAnyPermission: () => false,
});

export function PermissionProvider({
  permissions,
  children,
}: {
  permissions: string[];
  children: ReactNode;
}) {
  return (
    <PermissionContext.Provider
      value={{
        permissions,
        hasPermission: (key) => checkPermission(permissions, key),
        hasAnyPermission: (...keys) => checkAny(permissions, ...keys),
      }}
    >
      {children}
    </PermissionContext.Provider>
  );
}

export function usePermissions() {
  return useContext(PermissionContext);
}
