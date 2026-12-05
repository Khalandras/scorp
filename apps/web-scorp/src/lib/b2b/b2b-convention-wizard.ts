import { facadePortalB2b } from "@/content/facade";

export type WizardStepId = "partner" | "content" | "signature" | "finalize" | "documents";

export const WIZARD_STEP_ORDER: WizardStepId[] = [
  "partner",
  "content",
  "signature",
  "finalize",
  "documents",
];

export const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Brouillon",
  PENDING_COUNTERPARTY: "En attente partie B",
  PENDING_DUAL_SIGNATURE: "Validation partie B",
  COUNTERPARTY_ACCEPTED: "Acceptée par B",
  REJECTED_BY_B: "Refusée par B",
  PENDING_CABINET: "Visa cabinet",
  ACTIVE: "En vigueur",
  REJECTED_BY_CABINET: "Refus cabinet",
  CANCELLED: "Annulée",
};

export type WizardFormSnapshot = {
  counterpartyId: string;
  activationMode: string | null;
  agreementId?: string | null;
  status?: string;
};

export function canOpenStep(step: WizardStepId, snap: WizardFormSnapshot): boolean {
  if (step === "partner") return true;
  if (!snap.counterpartyId) return false;
  if (step === "content" || step === "signature") return true;
  if (step === "finalize") return Boolean(snap.agreementId) || Boolean(snap.activationMode);
  if (step === "documents") return Boolean(snap.agreementId);
  return false;
}

export function completedSteps(snap: WizardFormSnapshot): Set<WizardStepId> {
  const done = new Set<WizardStepId>();
  if (snap.counterpartyId) done.add("partner");
  if (snap.counterpartyId) done.add("content");
  if (snap.activationMode) done.add("signature");
  if (snap.agreementId) {
    done.add("finalize");
    if (snap.status === "ACTIVE") done.add("documents");
  }
  return done;
}

export function deriveWizardStep(snap: WizardFormSnapshot): WizardStepId {
  if (!snap.counterpartyId) return "partner";
  if (!snap.activationMode && !snap.agreementId) return "signature";
  if (!snap.agreementId) return "finalize";
  if (snap.status === "ACTIVE") return "documents";
  return "finalize";
}

export type NextStepAction = "scroll_finalize" | "scroll_invite" | "scroll_documents" | "open_signature";

export type NextStepMessage = {
  title: string;
  body: string;
  actionHint?: string;
  action?: NextStepAction;
  actionLabel?: string;
};

export function getNextStepMessage(input: {
  status: string;
  activationMode?: string | null;
  cabinetVisaPolicy?: string | null;
  cabinetVisaStatus?: string | null;
}): NextStepMessage {
  const { status, activationMode, cabinetVisaPolicy } = input;

  if (status === "DRAFT") {
    if (activationMode === "ASYNC") {
      return {
        title: facadePortalB2b.nextStepTitle,
        body: "Brouillon prêt : envoyez le projet à la partie B ou demandez un visa si nécessaire.",
        action: "scroll_finalize",
        actionLabel: facadePortalB2b.nextStepActionFinalize,
      };
    }
    return {
      title: facadePortalB2b.nextStepTitle,
      body: "Vérifiez le contenu puis activez selon le mode de signature choisi.",
      action: "scroll_finalize",
      actionLabel: facadePortalB2b.nextStepActionFinalize,
    };
  }
  if (status === "PENDING_COUNTERPARTY") {
    return {
      title: facadePortalB2b.nextStepTitle,
      body: "En attente de l'acceptation de la partie B.",
      action: "scroll_invite",
      actionLabel: facadePortalB2b.nextStepActionInvite,
    };
  }
  if (status === "PENDING_DUAL_SIGNATURE") {
    return {
      title: facadePortalB2b.nextStepTitle,
      body: "Le dirigeant B doit confirmer dans le portail.",
      action: "scroll_finalize",
      actionLabel: facadePortalB2b.dualConfirmButton,
    };
  }
  if (status === "COUNTERPARTY_ACCEPTED" && cabinetVisaPolicy === "REQUIRED_BEFORE_ACTIVE") {
    return {
      title: facadePortalB2b.nextStepTitle,
      body: "Soumettez le dossier au cabinet pour visa avant activation.",
      action: "scroll_finalize",
      actionLabel: facadePortalB2b.requestCabinetVisaButton,
    };
  }
  if (status === "PENDING_CABINET") {
    return {
      title: facadePortalB2b.nextStepTitle,
      body: "Visa cabinet en cours.",
    };
  }
  if (status === "ACTIVE") {
    return {
      title: facadePortalB2b.nextStepTitle,
      body: facadePortalB2b.deliverablesDone,
      action: "scroll_documents",
      actionLabel: facadePortalB2b.nextStepActionDocuments,
    };
  }
  if (status === "REJECTED_BY_B" || status === "REJECTED_BY_CABINET") {
    return {
      title: "Contrat refusé",
      body: "Corrigez le projet ou ouvrez un nouveau contrat si besoin.",
    };
  }
  return {
    title: facadePortalB2b.nextStepTitle,
    body: STATUS_LABELS[status] ?? status,
  };
}

export function getListNextStepHint(status: string): string | null {
  const msg = getNextStepMessage({ status });
  return msg.actionLabel ?? msg.actionHint ?? msg.body;
}