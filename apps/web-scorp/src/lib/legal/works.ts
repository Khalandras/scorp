export type LegalWorkKey =
  | "seven-code-penal-crimes-et-peines"
  | "seven-liste-des-infractions"
  | "seven-code-procedure-criminelle"
  | "seven-constitution"
  | "seven-code-de-la-route"
  | "seven-code-de-l-irs";

export const WORK_ALL = "all" as const;
export type LegalWorkScope = LegalWorkKey | typeof WORK_ALL;

export const LEGAL_WORKS: {
  key: LegalWorkKey;
  label: string;
  short: string;
  sort: number;
}[] = [
  {
    key: "seven-code-penal-crimes-et-peines",
    label: "Code pénal (crimes et peines)",
    short: "Pénal",
    sort: 10,
  },
  {
    key: "seven-liste-des-infractions",
    label: "Liste des infractions",
    short: "Infractions",
    sort: 15,
  },
  {
    key: "seven-code-procedure-criminelle",
    label: "Code de procédure criminelle",
    short: "Procédure",
    sort: 20,
  },
  {
    key: "seven-constitution",
    label: "Constitution de San Andreas",
    short: "Constitution",
    sort: 30,
  },
  { key: "seven-code-de-la-route", label: "Code de la route", short: "Route", sort: 40 },
  { key: "seven-code-de-l-irs", label: "Code de l'IRS", short: "IRS", sort: 50 },
];

/** Anciens liens LSC 2021 (bookmarks, affaires) */
export const LEGACY_WORK_ALIASES: Record<string, LegalWorkKey> = {
  "peines-2021": "seven-code-penal-crimes-et-peines",
  "penal-procedure-2021": "seven-code-procedure-criminelle",
  "civil-2021": "seven-code-procedure-criminelle",
  "route-2021": "seven-code-de-la-route",
  "constitution-us-2021": "seven-constitution",
  "constitution-equiv-2021": "seven-constitution",
};

export function normalizeWorkKey(key: string | undefined): LegalWorkKey | null {
  if (!key) return null;
  if (isLegalWorkKey(key)) return key;
  return LEGACY_WORK_ALIASES[key] ?? null;
}

export function workLabel(key: string): string {
  const normalized = normalizeWorkKey(key);
  if (normalized) {
    return LEGAL_WORKS.find((w) => w.key === normalized)?.label ?? normalized;
  }
  return key;
}

export function isLegalWorkKey(key: string): key is LegalWorkKey {
  return LEGAL_WORKS.some((w) => w.key === key);
}

export function resolveWorkScope(workParam: string | undefined): {
  tab: LegalWorkKey;
  scopeAll: boolean;
  legacyRedirect: boolean;
} {
  if (workParam === WORK_ALL) {
    return { tab: DEFAULT_WORK, scopeAll: true, legacyRedirect: false };
  }
  const legacy = workParam ? LEGACY_WORK_ALIASES[workParam] : undefined;
  if (legacy) {
    return { tab: legacy, scopeAll: false, legacyRedirect: true };
  }
  const tab = workParam && isLegalWorkKey(workParam) ? workParam : DEFAULT_WORK;
  return { tab, scopeAll: false, legacyRedirect: false };
}

export const DEFAULT_WORK: LegalWorkKey = "seven-code-penal-crimes-et-peines";
export const PAGE_SIZE = 45;