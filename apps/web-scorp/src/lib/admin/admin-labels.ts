import { SITE_ROLE_LABELS } from "@/lib/admin-roles";
import {
  ClientKind,
  EmploymentContractStatus,
  InterOrgAgreementStatus,
  InterOrgCabinetVisaStatus,
  OrgRole,
  RequestStatus,
  SiteRole,
} from "@khalandras/db-scorp";

export type AdminBadgeTone = "neutral" | "success" | "danger" | "warning" | "info" | "gold";

export function adminBadgeClass(tone: AdminBadgeTone): string {
  switch (tone) {
    case "success":
      return "border-emerald-500/40 bg-emerald-950/30 text-emerald-200";
    case "danger":
      return "border-red-500/40 bg-red-950/30 text-red-200";
    case "warning":
      return "border-amber-500/40 bg-amber-950/30 text-amber-200";
    case "info":
      return "border-sky-500/40 bg-sky-950/30 text-sky-200";
    case "gold":
      return "border-[color-mix(in_srgb,var(--scorp-gold)_40%,transparent)] bg-[color-mix(in_srgb,var(--scorp-gold)_8%,transparent)] text-[var(--scorp-gold)]";
    default:
      return "border-[var(--portal-border)] text-[var(--scorp-muted)]";
  }
}

export function requestStatusLabel(status: RequestStatus): { label: string; tone: AdminBadgeTone } {
  switch (status) {
    case RequestStatus.PENDING:
      return { label: "En attente", tone: "warning" };
    case RequestStatus.APPROVED:
      return { label: "Acceptée", tone: "success" };
    case RequestStatus.REJECTED:
      return { label: "Refusée", tone: "danger" };
    default:
      return { label: status, tone: "neutral" };
  }
}

export function interOrgAgreementStatusLabel(status: InterOrgAgreementStatus): {
  label: string;
  tone: AdminBadgeTone;
} {
  const map: Record<InterOrgAgreementStatus, { label: string; tone: AdminBadgeTone }> = {
    DRAFT: { label: "Brouillon", tone: "neutral" },
    PENDING_COUNTERPARTY: { label: "En attente contrepartie", tone: "warning" },
    PENDING_DUAL_SIGNATURE: { label: "Double signature", tone: "warning" },
    COUNTERPARTY_ACCEPTED: { label: "Contrepartie OK", tone: "info" },
    REJECTED_BY_B: { label: "Refusée (B)", tone: "danger" },
    PENDING_CABINET: { label: "Visa cabinet", tone: "warning" },
    ACTIVE: { label: "Active", tone: "success" },
    REJECTED_BY_CABINET: { label: "Refus cabinet", tone: "danger" },
    CANCELLED: { label: "Annulée", tone: "neutral" },
  };
  return map[status] ?? { label: status, tone: "neutral" };
}

export function cabinetVisaStatusLabel(status: InterOrgCabinetVisaStatus): {
  label: string;
  tone: AdminBadgeTone;
} {
  switch (status) {
    case InterOrgCabinetVisaStatus.PENDING:
      return { label: "Visa en attente", tone: "warning" };
    case InterOrgCabinetVisaStatus.GRANTED:
      return { label: "Visa accordé", tone: "success" };
    case InterOrgCabinetVisaStatus.DENIED:
      return { label: "Visa refusé", tone: "danger" };
    case InterOrgCabinetVisaStatus.NOT_REQUESTED:
      return { label: "Visa non demandé", tone: "neutral" };
    default:
      return { label: status, tone: "neutral" };
  }
}

export function clientKindLabel(kind: ClientKind): string {
  switch (kind) {
    case "INDIVIDUAL":
      return "Particulier";
    case "ORG_MEMBER":
      return "Membre entreprise";
    case "MIXED":
      return "Mixte";
    default:
      return kind;
  }
}

export function orgRoleLabel(role: OrgRole): string {
  const map: Partial<Record<OrgRole, string>> = {
    CEO: "CEO",
    CO_OWNER: "Copatron",
    LEGAL_REP: "Représentant légal",
    MANAGER: "Manager",
    EMPLOYEE: "Employé",
    CUSTOM: "Rôle personnalisé",
  };
  return map[role] ?? role;
}

export function employmentContractStatusLabel(status: EmploymentContractStatus): {
  label: string;
  tone: AdminBadgeTone;
} {
  switch (status) {
    case EmploymentContractStatus.DRAFT:
      return { label: "Brouillon", tone: "warning" };
    case EmploymentContractStatus.FINAL:
      return { label: "Finalisé", tone: "success" };
    default:
      return { label: status, tone: "neutral" };
  }
}

export function siteRoleDisplayBadge(user: {
  siteRole: SiteRole;
  isCeo: boolean;
  khandralasModerator: boolean;
}): { label: string; tone: AdminBadgeTone } {
  if (user.isCeo) {
    return { label: "PDG", tone: "gold" };
  }
  if (user.khandralasModerator && user.siteRole !== SiteRole.VISITOR) {
    return { label: "Assistant S·CORP.", tone: "info" };
  }
  if (user.siteRole === SiteRole.MANAGER) {
    return { label: "Associé confirmé", tone: "gold" };
  }
  if (user.siteRole === SiteRole.ASSISTANT) {
    return { label: "Collaborateur cabinet", tone: "info" };
  }
  if (user.siteRole === SiteRole.CLIENT) {
    return { label: "Client / patron", tone: "neutral" };
  }
  return { label: SITE_ROLE_LABELS[user.siteRole] ?? "Visiteur", tone: "neutral" };
}