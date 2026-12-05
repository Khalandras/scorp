"use client";

import { facadePortalB2b } from "@/content/facade";
import type { NextStepAction, NextStepMessage } from "@/lib/b2b/b2b-convention-wizard";

export function B2bNextStepBanner({
  message,
  onAction,
}: {
  message: NextStepMessage;
  onAction?: (action: NextStepAction) => void;
}) {
  return (
    <div className="portal-card mb-4 border border-[var(--scorp-gold)]/25 bg-[color-mix(in_srgb,var(--scorp-gold)_6%,transparent)] p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--scorp-gold)]">{message.title}</p>
      <p className="mt-2 text-sm text-[var(--scorp-text)]">{message.body}</p>
      {message.action && message.actionLabel && onAction ? (
        <button
          type="button"
          className="scorp-btn-secondary mt-3 text-xs"
          onClick={() => onAction(message.action!)}
        >
          {message.actionLabel}
        </button>
      ) : message.actionHint ? (
        <p className="mt-2 text-xs text-[var(--scorp-muted)]">{message.actionHint}</p>
      ) : null}
    </div>
  );
}

export function B2bCabinetRoleOneLiner() {
  return (
    <p className="mb-4 text-xs text-[var(--scorp-muted)]">{facadePortalB2b.wizardCabinetRoleOneLiner}</p>
  );
}