"use client";

import { useState } from "react";
import Link from "next/link";
import { ContractsNewButton } from "@/components/portal/contracts/ContractsNewButton";
import { facadePortalContracts } from "@/content/facade";

export function OrgDocumentCreateChooser({
  orgId,
  canCdi,
  canMandat,
  canB2b,
  compact = false,
}: {
  orgId: string;
  canCdi: boolean;
  canMandat: boolean;
  canB2b: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const mandatHref = `/portal/tools/engagements?orgId=${encodeURIComponent(orgId)}&template=enterprise_mandate`;
  const b2bHref = `/portal/conventions/new?authorOrgId=${encodeURIComponent(orgId)}`;

  if (!canCdi && !canMandat && !canB2b) return null;

  return (
    <>
      <button
        type="button"
        className={compact ? "scorp-focus-ring rounded border border-[var(--portal-border)] px-2 py-1 text-[10px] text-white hover:border-[var(--scorp-gold)]" : "scorp-btn-primary text-sm"}
        onClick={(e) => {
          if (compact) e.stopPropagation();
          setOpen(true);
        }}
      >
        {facadePortalContracts.newDocumentChooserTitle}
      </button>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal
          aria-labelledby="org-doc-chooser-title"
        >
          <div className="portal-card max-h-[90vh] w-full max-w-lg overflow-y-auto p-4 shadow-xl">
            <h2 id="org-doc-chooser-title" className="font-display text-lg text-white">
              {facadePortalContracts.newDocumentChooserTitle}
            </h2>
            <p className="mt-2 text-sm text-[var(--scorp-muted)]">
              {facadePortalContracts.newDocumentChooserLead}
            </p>
            <ul className="mt-6 space-y-3">
              {canMandat ? (
                <li className="rounded border border-[var(--scorp-border)] p-4">
                  <p className="font-medium text-white">{facadePortalContracts.newDocumentMandatTitle}</p>
                  <p className="mt-1 text-xs text-[var(--scorp-muted)]">
                    {facadePortalContracts.newDocumentMandatText}
                  </p>
                  <Link href={mandatHref} className="scorp-btn-secondary mt-3 inline-block text-sm">
                    {facadePortalContracts.dossierCabinetMandate}
                  </Link>
                </li>
              ) : (
                <li className="rounded border border-dashed border-[var(--scorp-border)] p-4 opacity-80">
                  <p className="font-medium text-white">{facadePortalContracts.newDocumentMandatTitle}</p>
                  <p className="mt-1 text-xs text-[var(--scorp-muted)]">
                    {facadePortalContracts.newDocumentMandatDisabled}
                  </p>
                </li>
              )}
              {canB2b ? (
                <li className="rounded border border-[var(--scorp-border)] p-4">
                  <p className="font-medium text-white">{facadePortalContracts.newDocumentB2bTitle}</p>
                  <p className="mt-1 text-xs text-[var(--scorp-muted)]">
                    {facadePortalContracts.newDocumentB2bText}
                  </p>
                  <Link href={b2bHref} className="scorp-btn-secondary mt-3 inline-block text-sm">
                    {facadePortalContracts.dossierInterOrgContract}
                  </Link>
                </li>
              ) : null}
              {canCdi ? (
                <li className="rounded border border-[var(--scorp-border)] p-4">
                  <p className="font-medium text-white">{facadePortalContracts.newDocumentCdiTitle}</p>
                  <p className="mt-1 text-xs text-[var(--scorp-muted)]">
                    {facadePortalContracts.newDocumentCdiText}
                  </p>
                  <div className="mt-3">
                    <ContractsNewButton organizationId={orgId} label={facadePortalContracts.newDocumentCdiTitle} />
                  </div>
                </li>
              ) : null}
            </ul>
            <button
              type="button"
              className="scorp-btn-secondary mt-6 w-full text-sm"
              onClick={() => setOpen(false)}
            >
              Fermer
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}