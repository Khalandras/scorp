import Link from "next/link";

const LEGAL_FORM_LABELS: Record<string, string> = {
  LTD: "LTD (société)",
  SOLE_PROP: "Entreprise individuelle",
  FRANCHISE: "Franchise",
  SUBSIDIARY: "Filiale",
};

function legalFormLabelFr(code: string): string {
  return LEGAL_FORM_LABELS[code] ?? code;
}

type Props = {
  organizationId: string;
  displayName: string;
  legalName: string;
  legalForm: string;
  representativeName: string;
};

export function ContractEmployerBanner({
  organizationId,
  displayName,
  legalName,
  legalForm,
  representativeName,
}: Props) {
  return (
    <div className="portal-card portal-card--holo flex flex-wrap items-start justify-between gap-3 p-4 text-sm">
      <div>
        <p className="portal-signal-label text-[var(--portal-cyber-accent-dim)]">Employeur émetteur</p>
        <p className="mt-1 font-medium text-white">{displayName}</p>
        <p className="text-xs text-[var(--scorp-muted)]">
          {legalName} · {legalFormLabelFr(legalForm)}
        </p>
        <p className="mt-1 text-xs text-[var(--scorp-muted)]">Représentant : {representativeName}</p>
      </div>
      <Link
        href={`/portal/tools/contracts/org/${encodeURIComponent(organizationId)}`}
        className="scorp-link text-xs self-center"
      >
        Fiche structure
      </Link>
    </div>
  );
}