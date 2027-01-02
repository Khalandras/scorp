import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";

/** Actes que le cabinet peut adresser en son nom ou pour une personne représentée, sans dossier. */
export const FREE_SENDER_TEMPLATES = ["mise_en_demeure_civile", "mise_en_demeure_42", "ecrit_libre"];

export type LegalActSenderMode = "cabinet" | "represente";

export function hasFreeSender(templateKey: string): boolean {
  return FREE_SENDER_TEMPLATES.includes(templateKey);
}

function text(value: unknown): string {
  return String(value ?? "").trim();
}

/** Sans choix explicite (actes antérieurs), un nom saisi vaut personne représentée. */
export function resolveSenderMode(params: ProcedureActParams): LegalActSenderMode {
  if (params.senderMode === "cabinet" || params.senderMode === "represente") return params.senderMode;
  return text(params.clientDisplayName) ? "represente" : "cabinet";
}

/** Ligne d'en-tête désignant l'expéditeur ou le client, vide si rien n'est à afficher. */
export function legalActPartyLabel(templateKey: string, params: ProcedureActParams): string {
  const name = text(params.clientDisplayName);
  if (!hasFreeSender(templateKey)) return name ? `Client : ${name}` : "";
  if (resolveSenderMode(params) === "cabinet") return "Expéditeur : Cabinet S·CORP.";
  return name ? `Pour le compte de : ${name}` : "";
}

export type LegalActPublishIssue = "missing_recipient" | "missing_sender";

export const LEGAL_ACT_PUBLISH_ISSUE_LABELS: Record<LegalActPublishIssue, string> = {
  missing_recipient: "Indiquez un destinataire avant de publier.",
  missing_sender: "Indiquez la personne représentée avant de publier.",
};

export function legalActPublishIssue(
  templateKey: string,
  params: ProcedureActParams,
): LegalActPublishIssue | null {
  if (!hasFreeSender(templateKey)) return null;
  if (!text(params.recipientLabel)) return "missing_recipient";
  if (resolveSenderMode(params) === "represente" && !text(params.clientDisplayName)) return "missing_sender";
  return null;
}
