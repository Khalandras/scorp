"use client";

import { useState } from "react";
import { facadePortalB2b } from "@/content/facade";

export function B2bConventionsHelp() {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-4">
      <button
        type="button"
        className="scorp-link text-xs text-[var(--scorp-muted)]"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {facadePortalB2b.listHowItWorksTitle}
      </button>
      {open ? (
        <div className="portal-card mt-3 space-y-3 p-4 text-sm">
          <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.listHowItWorksLead}</p>
          <div className="space-y-2 text-xs text-[var(--scorp-text)]">
            <p>
              <strong className="text-white">{facadePortalB2b.listScenarioOnSiteTitle}</strong>
              {": "}
              {facadePortalB2b.listScenarioOnSiteBody}
            </p>
            <p>
              <strong className="text-white">{facadePortalB2b.listScenarioRemoteTitle}</strong>
              {": "}
              {facadePortalB2b.listScenarioRemoteBody}
            </p>
            <p>
              <strong className="text-white">{facadePortalB2b.listScenarioVisaTitle}</strong>
              {": "}
              {facadePortalB2b.listScenarioVisaBody}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}