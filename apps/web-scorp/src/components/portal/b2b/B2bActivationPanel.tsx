"use client";

import { facadePortalB2b } from "@/content/facade";

type Props = {
  agreementId: string;
  status: string;
  activationMode: string;
  cabinetVisaPolicy: string;
  cabinetVisaStatus: string;
  busy: boolean;
  coPresentNote: string;
  coPresentAttested: boolean;
  onCoPresentNote: (v: string) => void;
  onCoPresentAttested: (v: boolean) => void;
  onActivate: (path: string, body?: Record<string, unknown>) => void;
};

export function B2bActivationPanel({
  status,
  activationMode,
  cabinetVisaPolicy,
  cabinetVisaStatus,
  busy,
  coPresentNote,
  coPresentAttested,
  onCoPresentNote,
  onCoPresentAttested,
  onActivate,
}: Props) {
  const isAsync = activationMode === "ASYNC";
  const isAttest = activationMode === "CO_PRESENT_ATTEST";
  const isDual = activationMode === "CO_PRESENT_DUAL";

  return (
    <section className="portal-card space-y-3 p-4">
      <h2 className="text-sm font-medium text-white">{facadePortalB2b.activationPanelTitle}</h2>
      <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.activationPanelLead}</p>

      {isAttest && status === "DRAFT" ? (
        <>
          <label className="block text-xs text-[var(--scorp-muted)]">
            Note de séance (optionnel)
            <textarea
              className="scorp-field mt-1 min-h-[64px] w-full text-sm"
              value={coPresentNote}
              onChange={(e) => onCoPresentNote(e.target.value)}
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={coPresentAttested}
              onChange={(e) => onCoPresentAttested(e.target.checked)}
            />
            {facadePortalB2b.coPresentAttestLabel}
          </label>
          <button
            type="button"
            className="scorp-btn-primary text-sm"
            disabled={busy || !coPresentAttested}
            onClick={() =>
              onActivate("activate-attest", { coPresentAttested: true, coPresentNote: coPresentNote || undefined })
            }
          >
            {facadePortalB2b.activateCoPresentButton}
          </button>
        </>
      ) : null}

      {isDual && status === "DRAFT" ? (
        <button
          type="button"
          className="scorp-btn-primary text-sm"
          disabled={busy}
          onClick={() => onActivate("activate-dual-start", { coPresentNote: coPresentNote || undefined })}
        >
          {facadePortalB2b.dualStartButton}
        </button>
      ) : null}

      {isDual && status === "PENDING_DUAL_SIGNATURE" ? (
        <button
          type="button"
          className="scorp-btn-primary text-sm"
          disabled={busy}
          onClick={() => onActivate("confirm-party-b")}
        >
          {facadePortalB2b.dualConfirmButton}
        </button>
      ) : null}

      {isAsync && status === "DRAFT" ? (
        <button type="button" className="scorp-btn-secondary text-sm" disabled={busy} onClick={() => onActivate("send")}>
          Envoyer à la contrepartie
        </button>
      ) : null}

      {status === "COUNTERPARTY_ACCEPTED" && cabinetVisaPolicy === "REQUIRED_BEFORE_ACTIVE" ? (
        <button type="button" className="scorp-btn-secondary text-sm" disabled={busy} onClick={() => onActivate("submit-cabinet")}>
          Soumettre au cabinet
        </button>
      ) : null}

      {status === "ACTIVE" && cabinetVisaPolicy === "OPTIONAL_AFTER" && cabinetVisaStatus === "NOT_REQUESTED" ? (
        <button type="button" className="scorp-btn-secondary text-sm" disabled={busy} onClick={() => onActivate("request-cabinet-visa")}>
          {facadePortalB2b.requestCabinetVisaButton}
        </button>
      ) : null}
    </section>
  );
}