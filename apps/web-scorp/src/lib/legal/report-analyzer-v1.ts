export type MatterCharge = {
  label: string;
  ref?: string;
  source: "arrest" | "accusation" | "pv";
};

export type ReportAnalysisResult = {
  timeline: { label: string; snippet: string }[];
  keywords: string[];
  suggestedReferences: string[];
  charges: MatterCharge[];
  checklist: {
    id: string;
    label: string;
    status: "ok" | "warn" | "unknown";
    detail: string;
  }[];
  defenseAngles: string[];
};

const REF_MAP: { pattern: RegExp; ref: string }[] = [
  { pattern: /garde.?à.?vue|rétention|mise en état d'arrestation/i, ref: "3.1" },
  { pattern: /perquisition|fouille/i, ref: "3.2" },
  { pattern: /droits|miranda|notification/i, ref: "2.1.5" },
  { pattern: /mandat/i, ref: "2.1.4" },
  { pattern: /vice de procédure|illicite|sans motif/i, ref: "4.1" },
  { pattern: /procureur|bureau du procureur/i, ref: "2.1.2" },
];

export function analyzePoliceReportV1(rawText: string): ReportAnalysisResult {
  const timeline: ReportAnalysisResult["timeline"] = [];
  const lines = rawText.split(/\n/).filter((l) => l.trim().length > 0);
  for (const line of lines.slice(0, 40)) {
    if (/\d{1,2}[:h]\d{2}|\d{1,2}\/\d{1,2}/i.test(line)) {
      timeline.push({ label: "Événement relevé", snippet: line.trim().slice(0, 240) });
    }
  }

  const keywords = new Set<string>();
  for (const { pattern } of REF_MAP) {
    if (pattern.test(rawText)) {
      const m = rawText.match(pattern);
      if (m?.[0]) keywords.add(m[0].toLowerCase());
    }
  }

  const suggestedReferences = new Set<string>();
  for (const { pattern, ref } of REF_MAP) {
    if (pattern.test(rawText)) suggestedReferences.add(`Art. ${ref}`);
  }

  const notifiedRights = /notification.{0,40}droits|droits.{0,40}lues/i.test(rawText);
  const suspicion = /suspicion raisonnable/i.test(rawText);
  const warrant = /mandat/i.test(rawText);

  const checklist: ReportAnalysisResult["checklist"] = [
    {
      id: "rights",
      label: "Notification des droits de l'accusé (art. 2.1.5)",
      status: notifiedRights ? "ok" : "warn",
      detail: notifiedRights
        ? "Le rapport mentionne une notification des droits."
        : "Aucune mention explicite détectée. À confronter au procès-verbal complet.",
    },
    {
      id: "suspicion",
      label: "Suspicion raisonnable à l'interpellation (art. 3.1)",
      status: suspicion ? "ok" : "unknown",
      detail: suspicion
        ? "Le rapport invoque une suspicion raisonnable."
        : "Motif d'interpellation à clarifier.",
    },
    {
      id: "warrant",
      label: "Mandat judiciaire si perquisition hors flagrant (art. 3.2)",
      status: warrant ? "ok" : "unknown",
      detail: warrant
        ? "Un mandat est mentionné."
        : "Vérifier si une fouille ou perquisition est décrite sans mandat.",
    },
  ];

  const defenseAngles: string[] = [];
  if (!notifiedRights) {
    defenseAngles.push(
      "Demander l'exclusion des aveux ou des éléments postérieurs à une notification des droits non conforme (art. 4.1, art. 2.1.5).",
    );
  }
  if (!suspicion) {
    defenseAngles.push(
      "Contester le fondement de l'interpellation faute de suspicion raisonnable articulée (art. 3.1 B).",
    );
  }
  if (/fouille|perquisition/i.test(rawText) && !warrant) {
    defenseAngles.push(
      "Examiner la légalité des fouilles au regard des exceptions du code (art. 3.2 A).",
    );
  }
  if (defenseAngles.length === 0) {
    defenseAngles.push(
      "Requalifier les faits et préparer la contradiction sur la preuve au-delà de tout doute raisonnable.",
    );
  }

  const charges: MatterCharge[] = [];
  const chargeLines = rawText.split(/\n/).filter((l) => /chef|accus|charge|violation|art\.?\s*\d/i.test(l));
  for (const line of chargeLines.slice(0, 8)) {
    const refMatch = line.match(/art\.?\s*([\d.]+)/i);
    const source: MatterCharge["source"] = /accus/i.test(line)
      ? "accusation"
      : /arrest/i.test(line)
        ? "arrest"
        : "pv";
    charges.push({
      label: line.trim().slice(0, 160),
      ref: refMatch ? refMatch[1] : undefined,
      source,
    });
  }

  return {
    timeline: timeline.slice(0, 12),
    keywords: [...keywords],
    suggestedReferences: [...suggestedReferences],
    charges,
    checklist,
    defenseAngles,
  };
}
