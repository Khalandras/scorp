import { facadePortalEngagements } from "@/content/facade";

export type EngagementWizardStepId = "structure" | "content" | "validation" | "documents";

export const ENGAGEMENT_WIZARD_STEPS: EngagementWizardStepId[] = [
  "structure",
  "content",
  "validation",
  "documents",
];

const STEP_LABELS: Record<EngagementWizardStepId, string> = {
  structure: "Structure",
  content: "Contenu",
  validation: "Validation",
  documents: "Documents",
};

export function engagementWizardStepLabels(): { id: EngagementWizardStepId; label: string }[] {
  return ENGAGEMENT_WIZARD_STEPS.map((id) => ({
    id,
    label: id === "structure" ? facadePortalEngagements.clientOrgSectionTitle : STEP_LABELS[id],
  }));
}

export type EngagementWizardSnap = {
  organizationId: string | null;
  engagementId?: string | null;
  status?: string;
};

export function deriveEngagementWizardStep(snap: EngagementWizardSnap): EngagementWizardStepId {
  if (!snap.organizationId) return "structure";
  if (!snap.engagementId) return "content";
  if (snap.status === "FINAL") return "documents";
  return "validation";
}

export function engagementCompletedSteps(snap: EngagementWizardSnap): Set<EngagementWizardStepId> {
  const done = new Set<EngagementWizardStepId>();
  if (snap.organizationId) {
    done.add("structure");
    done.add("content");
  }
  if (snap.engagementId) done.add("validation");
  if (snap.status === "FINAL") done.add("documents");
  return done;
}

export function canOpenEngagementWizardStep(
  step: EngagementWizardStepId,
  snap: EngagementWizardSnap,
): boolean {
  if (step === "structure") return true;
  if (!snap.organizationId) return false;
  if (step === "content") return true;
  if (!snap.engagementId) return false;
  if (step === "validation") return true;
  if (step === "documents") return snap.status === "FINAL";
  return false;
}