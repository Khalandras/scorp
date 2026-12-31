import { MatterStatus } from "@khalandras/db-scorp";
import { formatBordereauLawyersColumn } from "@/lib/commis/aggregate-commis-bordereau";
import { formatWeekLabelFr, mondayOfWeekParis } from "@/lib/commis/commis-week";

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

export type MatterListBordereauContext = {
  status: MatterStatus;
  closedAt: Date | null;
};

/** Libellé liste : null si pas commis. */
export function formatMatterListBordereauLine(
  isCommis: boolean,
  presences: MatterBordereauPresenceSlice[] | undefined,
  matter?: MatterListBordereauContext,
): string | null {
  if (!isCommis) return null;
  const names = uniqueBordereauLawyerNames(presences ?? []);
  const lawyers = names.length > 0 ? formatBordereauLawyersColumn(names) : null;
  if (matter?.status !== MatterStatus.CLOSED) {
    return lawyers ? `Bordereau : après clôture · ${lawyers}` : "Bordereau : en attente de clôture";
  }
  if (!matter.closedAt) {
    return lawyers ? `Bordereau : clôturé (date à confirmer) · ${lawyers}` : "Bordereau : clôturé sans date";
  }
  const week = formatWeekLabelFr(mondayOfWeekParis(matter.closedAt));
  if (!lawyers) return `Bordereau : ${week}`;
  return `Bordereau : ${week} · ${lawyers}`;
}