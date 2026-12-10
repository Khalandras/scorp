export type ModerationTone = "neutral" | "success" | "danger" | "warning" | "info";

export type ModerationActionLabel = {
  label: string;
  tone: ModerationTone;
};

const KNOWN: Record<string, ModerationActionLabel> = {
  access_approved: { label: "Accès accordé", tone: "success" },
  access_rejected: { label: "Accès refusé", tone: "danger" },
  patron_attachment_approved: { label: "Rattachement dirigeant validé", tone: "success" },
  patron_attachment_rejected: { label: "Rattachement dirigeant refusé", tone: "danger" },
  patron_via_invite: { label: "Patron via invitation", tone: "info" },
  co_owner_via_invite: { label: "Copatron via invitation", tone: "info" },
  user_update: { label: "Compte modifié", tone: "neutral" },
  org_member_invite: { label: "Membre structure invité", tone: "info" },
  b2b_cabinet_approved: { label: "Convention validée (cabinet)", tone: "success" },
  b2b_cabinet_rejected: { label: "Convention refusée (cabinet)", tone: "danger" },
  b2b_offering_approved: { label: "Offre B2B validée", tone: "success" },
  b2b_offering_rejected: { label: "Offre B2B refusée", tone: "danger" },
  b2b_co_present_attest: { label: "Attestation présence B2B", tone: "info" },
  b2b_dual_confirmed: { label: "Double validation B2B", tone: "success" },
  account_claim_approved: { label: "Accréditation validée", tone: "success" },
  account_claim_rejected: { label: "Accréditation refusée", tone: "danger" },
  employer_org_self_created: { label: "Structure auto-enregistrée", tone: "warning" },
};

function humanizeSnake(action: string): string {
  return action
    .split("_")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export function moderationLabelForAction(action: string): ModerationActionLabel {
  return KNOWN[action] ?? { label: humanizeSnake(action), tone: "neutral" };
}

export function moderationBadgeClass(tone: ModerationTone): string {
  switch (tone) {
    case "success":
      return "border-emerald-500/40 bg-emerald-950/30 text-emerald-200";
    case "danger":
      return "border-red-500/40 bg-red-950/30 text-red-200";
    case "warning":
      return "border-amber-500/40 bg-amber-950/30 text-amber-200";
    case "info":
      return "border-sky-500/40 bg-sky-950/30 text-sky-200";
    default:
      return "border-[var(--portal-border)] bg-[color-mix(in_srgb,var(--portal-cyber-surface)_60%,transparent)] text-[var(--scorp-muted)]";
  }
}