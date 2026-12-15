"use client";

import { facadePortalB2b } from "@/content/facade";

type Props = {
  authorOrgName: string;
};

export function B2bConventionIntroBanner({ authorOrgName }: Props) {
  return (
    <div className="portal-card mb-6 space-y-2 border border-[var(--scorp-border)] p-4">
      <p className="text-sm text-white">{facadePortalB2b.newPageLead}</p>
      <p className="text-sm text-[var(--scorp-muted)]">
        {facadePortalB2b.partyALabel} : <span className="text-[var(--scorp-text)]">{authorOrgName}</span>
      </p>
    </div>
  );
}