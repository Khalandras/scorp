const PROTECTED_MEMBER_PREFIXES = ["/account", "/ui"] as const;

export function isProtectedMemberPath(pathname: string): boolean {
  return PROTECTED_MEMBER_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
