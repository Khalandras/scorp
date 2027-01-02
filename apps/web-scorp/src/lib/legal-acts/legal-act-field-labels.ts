/** Libellés français pour valeurs techniques des selects et pièces jointes. */

export const ATTACHMENT_KIND_LABELS: Record<string, string> = {
  sms: "Échanges SMS / Téléphonie",
  releves: "Relevés bancaires",
  ems: "Rapport médical / EMS",
  photos: "Photographies",
  ecrits: "Écrits & Attestations",
};

const SELECT_LABELS: Record<string, Record<string, string>> = {
  senderMode: {
    cabinet: "Le cabinet S·CORP.",
    represente: "Une personne représentée",
  },
  timeCertification: {
    exact: "Horaires exacts vérifiés",
    approx: "Horaires approximatifs",
  },
  pgMode: {
    classement: "Demande de classement",
    abandon_partiel: "Abandon partiel des charges",
    requalification: "Requalification",
    negociation: "Négociation / comparution",
    irrecevabilite: "Irrecevabilité",
  },
  civilMode: {
    paiement: "Paiement d'une somme",
    execution_contrat: "Exécution du contrat",
    restitution: "Restitution",
    cessation_trouble: "Cessation du trouble",
  },
  ultimateDeadline: {
    "24h": "24 heures",
    "48h": "48 heures",
    "72h": "72 heures",
    "7d": "7 jours",
  },
  deadlineHours: {
    "24": "24 h",
    "48": "48 h",
    "72": "72 h",
  },
};

export function legalActOptionLabel(fieldKey: string, value: string): string {
  const mapped = SELECT_LABELS[fieldKey]?.[value];
  if (mapped) return mapped;
  if (ATTACHMENT_KIND_LABELS[value]) return ATTACHMENT_KIND_LABELS[value]!;
  return value;
}