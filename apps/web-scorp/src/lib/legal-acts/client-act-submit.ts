import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";

export type ClientActSubmitIssue = "missing_name" | "missing_recipient" | "missing_content";

export const CLIENT_ACT_SUBMIT_ISSUE_LABELS: Record<ClientActSubmitIssue, string> = {
  missing_name: "Indiquez votre nom ou celui de votre entreprise.",
  missing_recipient: "Indiquez le destinataire.",
  missing_content: "Décrivez les faits avant d'envoyer l'acte au cabinet.",
};

const filled = (value: unknown) => Boolean(String(value ?? "").trim());

function hasContent(templateKey: string, p: ProcedureActParams): boolean {
  switch (templateKey) {
    case "mise_en_demeure_civile":
      return filled(p.factsSummary);
    case "attestation_temoin":
      return filled(p.witnessName) && filled(p.witnessNarrative);
    case "chronologie_factuelle":
      return filled(p.introNote) || Boolean(p.sequences?.some((s) => s.entries?.some((e) => filled(e.fact))));
    case "plainte_reclamation_331":
      return filled(p.introNote) || Boolean(p.grievances?.some((g) => g.enabled && filled(g.text)));
    case "declaration_client":
      return (
        filled(p.introNote) ||
        filled(p.recognizedFacts) ||
        Boolean(p.denyAllFacts) ||
        Boolean(p.denials?.some(filled))
      );
    default:
      return false;
  }
}

export function clientActSubmitIssue(
  templateKey: string,
  params: ProcedureActParams,
): ClientActSubmitIssue | null {
  if (!filled(params.clientDisplayName)) return "missing_name";
  if (templateKey === "mise_en_demeure_civile" && !filled(params.recipientLabel)) return "missing_recipient";
  return hasContent(templateKey, params) ? null : "missing_content";
}
