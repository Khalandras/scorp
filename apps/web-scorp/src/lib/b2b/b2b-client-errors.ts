import { facadePortalB2b } from "@/content/facade";

const MESSAGES: Record<string, string> = {
  invalid_status:
    "Cette action n'est pas possible à l'étape actuelle du contrat. Rafraîchissez la page ou poursuivez l'étape affichée.",
  wrong_mode: "Le mode de signature choisi ne correspond pas à cette action.",
  forbidden: "Vous n'avez pas les droits pour cette action sur cette structure.",
  owner_required:
    "La partie B doit avoir un dirigeant titulaire rattaché au portail pour valider à distance.",
  not_editable: "Ce contrat n'est plus modifiable dans cet état.",
  counterparty_locked: "La partie B ne peut plus être modifiée.",
  attestation_required: "Cochez l'attestation de présence de la partie B.",
  activation_mode_required: facadePortalB2b.activationModeRequired,
  empty_offerings: facadePortalB2b.sendBlockedEmpty,
  unapproved_line: facadePortalB2b.sendBlockedAdHoc,
  unapproved_org_offering: facadePortalB2b.sendBlockedUnapproved,
  async_only: "Cette action est réservée au mode envoi à distance.",
  payer_invalid: "Structure payeuse invalide.",
  same_party: "Choisissez une entreprise partenaire distincte.",
  org_not_found: "Structure introuvable.",
  matter_not_found: "Affaire liée introuvable.",
  cabinet_not_required: "Aucun visa cabinet requis pour ce contrat.",
  visa_not_optional: "Le visa cabinet n'est pas optionnel sur ce contrat.",
  already_pending: "Une demande est déjà en cours.",
  not_found: "Contrat introuvable.",
  deliverables_failed: facadePortalB2b.deliverablesFailed,
};

export function b2bClientErrorMessage(code: string | undefined | null): string {
  if (!code) return "Action refusée.";
  return MESSAGES[code] ?? code;
}