const BLOCKED_RETURN_PATHS = [
  "/login", "/register", "/forgot-password", "/reset-password", "/verify-reset", "/verify-account",
] as const;

export function isBlockedReturnPath(pathname: string): boolean {
  const path = pathname.toLowerCase();
  return BLOCKED_RETURN_PATHS.some(
    (blocked) => path === blocked || path.startsWith(`${blocked}/`),
  );
}

function hasControlChars(value: string): boolean {
  // Reject C0 control characters and DEL, including decoded redirect input.
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/**
 * Decode then validate an in-app path. Rejects protocol-relative URLs,
 * backslashes, leftover encodings, and the /login blocklist.
 */
export function normalizeReturnToPath(raw: string): string | null {
  let current = raw.trim();
  if (!current || hasControlChars(current)) return null;

  for (let i = 0; i < 3; i += 1) {
    try {
      const decoded = decodeURIComponent(current.replace(/\+/g, " "));
      if (decoded === current) break;
      current = decoded;
      if (hasControlChars(current)) return null;
    } catch {
      return null;
    }
  }

  if (current.includes("\\") || /%2f/i.test(current) || current.includes("%")) {
    return null;
  }

  const pathname = current.split(/[?#]/, 1)[0] ?? current;
  if (!pathname.startsWith("/") || pathname.startsWith("//")) return null;
  if (pathname.includes("//")) return null;
  // Reject path traversal segments before browser URL canonicalization.
  if (pathname.split("/").some(segment => segment === "." || segment === "..")) return null;
  if (isBlockedReturnPath(pathname)) return null;

  return current;
}

/**
 * Validates a returnTo query value as a safe in-app relative path.
 */
export function parseReturnToParam(
  value: string | string[] | undefined | null,
): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string" || !raw) return null;
  return normalizeReturnToPath(raw);
}

export function safeReturnTo(
  value: string | string[] | undefined | null,
  fallback = "/",
): string {
  return parseReturnToParam(value) ?? fallback;
}

export function appendReturnToQuery(
  href: string,
  returnTo?: string | string[] | null,
): string {
  const safe = parseReturnToParam(returnTo ?? undefined);
  if (!safe) return href;

  const separator = href.includes("?") ? "&" : "?";
  return `${href}${separator}returnTo=${encodeURIComponent(safe)}`;
}
