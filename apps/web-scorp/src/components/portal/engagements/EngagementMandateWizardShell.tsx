"use client";

import { useMemo, type ReactNode } from "react";
import { PortalDocumentWizardShell } from "@/components/portal/PortalDocumentWizardShell";
import {
  canOpenEngagementWizardStep,
  deriveEngagementWizardStep,
  engagementCompletedSteps,
  engagementWizardStepLabels,
  type EngagementWizardStepId,
} from "@/lib/engagements/engagement-wizard";

export function EngagementMandateWizardShell({
  organizationId,
  engagementId,
  status,
  children,
}: {
  organizationId: string | null;
  engagementId: string;
  status: string;
  children: ReactNode;
}) {
  const snap = useMemo(
    () => ({ organizationId, engagementId, status }),
    [organizationId, engagementId, status],
  );
  const activeStep = deriveEngagementWizardStep(snap);
  const completed = engagementCompletedSteps(snap);
  const steps = engagementWizardStepLabels();

  return (
    <PortalDocumentWizardShell
      steps={steps}
      activeStep={activeStep}
      completedSteps={completed}
      canOpen={(step) => canOpenEngagementWizardStep(step, snap)}
      readOnly
    >
      {children}
    </PortalDocumentWizardShell>
  );
}