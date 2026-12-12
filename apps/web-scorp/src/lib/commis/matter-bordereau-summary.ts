import { formatBordereauLawyersColumn } from "@/lib/commis/aggregate-commis-bordereau";

export type MatterBordereauLawyerUser = {
  profile: { displayName: string } | null;
  discordUsername: string;
};

export type MatterBordereauPresenceSlice = {
  lawyerUser: MatterBordereauLawyerUser;
};

export function commisLawyerDisplayName(user: MatterBordereauLawyerUser): string {
  return user.profile?.displayName?.trim() || user.discordUsername?.trim() || "Avocat";
}

/**
 * Avocats distincts issus des présences commis (colonnes bordereau, pas le LEAD dossier).
 */
export function uniqueBordereauLawyerNames(
  presences: MatterBordereauPresenceSlice[],
): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  for (const p of presences) {
    const name = commisLawyerDisplayName(p.lawyerUser);
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return names;
}

/** Libellé liste : null si pas commis ou pas de données à afficher. */
export function formatMatterListBordereauLine(
  isCommis: boolean,
  presences: MatterBordereauPresenceSlice[] | undefined,
): string | null {
  if (!isCommis) return null;
  const list = uniqueBordereauLawyerNames(presences ?? []);
  if (list.length === 0) return "Bordereau : à saisir";
  return `Bordereau : ${formatBordereauLawyersColumn(list)}`;
}