export function suggestLoginUsernameFromCivilName(civilName: string): string {
  const parts = civilName
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].replace(/[^a-z0-9._-]/g, "");
  return `${parts[0]}.${parts[parts.length - 1]}`.replace(/[^a-z0-9._-]/g, "");
}