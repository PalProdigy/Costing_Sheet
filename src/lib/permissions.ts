export const WILDCARD = "*:*";

export const CUSTOMER_READ   = "customer:read";
export const CUSTOMER_CREATE = "customer:create";
export const CUSTOMER_UPDATE = "customer:update";
export const CUSTOMER_DELETE = "customer:delete";

export const VENDOR_READ   = "vendor:read";
export const VENDOR_CREATE = "vendor:create";
export const VENDOR_UPDATE = "vendor:update";
export const VENDOR_DELETE = "vendor:delete";

export const CUSTOMER_PO_CREATE = "cpo:create";
export const CUSTOMER_PO_UPDATE = "cpo:update";
export const CUSTOMER_PO_DELETE = "cpo:delete";

export const VENDOR_PO_CREATE = "vpo:create";
export const VENDOR_PO_UPDATE = "vpo:update";
export const VENDOR_PO_DELETE = "vpo:delete";

export const PERSON_READ   = "person:read";
export const PERSON_CREATE = "person:create";
export const PERSON_UPDATE = "person:update";
export const PERSON_DELETE = "person:delete";

export function hasPermission(permissions: string[], key: string): boolean {
  return permissions.includes(WILDCARD) || permissions.includes(key);
}

export function hasAnyPermission(permissions: string[], ...keys: string[]): boolean {
  return keys.some((k) => hasPermission(permissions, k));
}
