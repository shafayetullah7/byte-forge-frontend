/** Document-level gate. API authorization remains authoritative. */
export function isProtectedDocumentPath(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "").toLowerCase();
  return path === "/app" || path.startsWith("/app/") ||
    path === "/checkout" || path === "/checkout/confirmation";
}
