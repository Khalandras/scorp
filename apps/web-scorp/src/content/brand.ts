/** Marque vitrine et hôte prod (source unique). */

export const brand = {
  /** Raison sociale affichée dans contrats et UI (alignée sur content/scorp-law/contracts/theme.json). */
  legalName: "S·CORP.",
  /** Forme longue anglaise pour mentions réglementaires uniquement. */
  formalLegalName: "S Corporation",
  shortName: "S·CORP.",
  lockupWordmark: "CORP.",
  lockupBaseline: "Legal · Inquiry · Strategy",
  lockupAriaLabel: "S·CORP.",
  siteHost: "scorp.khalandras.eu",
  siteUrl: "https://scorp.khalandras.eu",
  hudRef: "REF · SCORP-VITRINE",
  registryHint: "LS/SCORP-2407",
  publicHeroTitle: "S·CORP.",
  publicHeroSubtitle: "Legal · Inquiry · Strategy · Los Santos",
  publicMetaDescription:
    "S·CORP. Défense pénale, enquête et conseil. Barreau de Los Santos, San Andreas.",
  publicOgDescription:
    "Legal, Inquiry, Strategy à Los Santos. Structure pluridisciplinaire S·CORP.",
  regulatoryMentions: {
    denomination:
      "S Corporation (S·CORP.), structure pluridisciplinaire à Los Santos. Direction : Maître Zachary Sinclair, CEO. Associé : Maître Lazarus Sinclair, named partner.",
    barreau:
      "Inscription au barreau de Los Santos (Zachary et Lazarus Sinclair). Registre interne : LS/SCORP-2407. Activité : défense pénale, enquête privée, conseil et stratégie.",
  },
} as const;