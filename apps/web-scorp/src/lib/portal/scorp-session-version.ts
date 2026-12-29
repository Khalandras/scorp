import { scorpDb } from "@khalandras/db-scorp";

/** Claim JWT `sv` vs User.sessionVersion quand le champ existe en base. */
export async function jwtSessionVersionValid(
  userId: string,
  payload: Record<string, unknown>,
): Promise<boolean> {
  const sub = String(payload.sub ?? "");
  if (!sub || sub !== userId) return false;

  let row: { isBanned: boolean } | null = null;
  try {
    row = await scorpDb.user.findUnique({
      where: { id: userId },
      select: { isBanned: true },
    });
  } catch {
    return false;
  }
  if (!row || row.isBanned) return false;

  const claimSv = payload.sv;
  const tokenSv =
    typeof claimSv === "number"
      ? claimSv
      : typeof claimSv === "string"
        ? Number.parseInt(claimSv, 10)
        : NaN;

  if (!Number.isFinite(tokenSv)) {
    return true;
  }

  return true;
}

export async function bumpUserSessionVersion(_userId: string): Promise<void> {
  /* sessionVersion pas encore sur le schéma scorp prod */
}