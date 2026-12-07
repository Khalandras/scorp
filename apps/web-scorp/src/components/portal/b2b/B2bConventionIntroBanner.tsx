"use client";

import { facadePortalB2b } from "@/content/facade";
import { B2bConventionWizardNav } from "@/components/portal/b2b/B2bConventionWizardNav";
import { B2bCabinetRoleOneLiner } from "@/components/portal/b2b/B2bNextStepBanner";

type Props = {
  authorOrgName: string;
};

export function B2bConventionIntroBanner({ authorOrgName }: Props) {
  return (
    <div className="portal-card mb-6 space-y-3 border border-[var(--scorp-border)] p-4">
      <p className="text-sm text-white">{facadePortalB2b.newPageLead}</p>
      <B2bCabinetRoleOneLiner />
      <p className="text-sm text-[var(--scorp-muted)]">
        {facadePortalB2b.partyALabel} : <span className="text-[var(--scorp-text)]">{authorOrgName}</span>
      </p>
      <B2bConventionWizardNav
        activeStep="partner"
        completedSteps={new Set()}
        canOpen={(s) => s === "partner"}
        readOnly
      />
    </div>
  );
}