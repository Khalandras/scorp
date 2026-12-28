import Link from "next/link";
import { canEditEmployerOrg } from "@/lib/contracts/org-access";
import {
  compensationPolicyLabelFr,
  legalFormLabelFr,
  sectorLabelFr,
} from "@/lib/contracts/display-labels";
import { OrgGovernancePanel } from "@/components/portal/contracts/OrgGovernancePanel";
import { OrgPendingClaimsPanel } from "@/components/portal/entreprise/OrgPendingClaimsPanel";
import { EmployerOrgLogoUpload } from "@/components/portal/contracts/EmployerOrgLogoUpload";
import { EmployerOrgSignatureUpload } from "@/components/portal/contracts/EmployerOrgSignatureUpload";
import { EmployerOrgDeletePanel } from "@/components/portal/contracts/EmployerOrgDeletePanel";
import { EmployerOrgThemeToggles } from "@/components/portal/contracts/EmployerOrgThemeToggles";
import { EmployerOrgEditForm } from "@/components/portal/contracts/EmployerOrgEditForm";
import { formatSaIbanDisplay } from "@/lib/banking/sa-iban";
import type { User } from "@khalandras/db-scorp";

type Sector = { id: string; labelFr: string };
type PolicyBySector = Record<string, string>;

type OrgRow = {
  id: string;
  displayName: string;
  legalName: string;
  addressRp: string;
  legalForm: string;
  representativeName: string;
  compensationPolicy: string;
  defaultSectorId: string;
  ownerUserId: string | null;
  createdByUserId: string;
  clientRecordId: string | null;
  representativeSignatureStorageKey: string | null;
  logoStorageKey: string | null;
  contractThemeJson: unknown;
  ibanPro: string | null;
  bankAccountHolder: string | null;
};

export function OrgIdentityPanel({
  org,
  user,
  staff,
  canDeleteOrg,
  sectors,
  defaultPolicyBySector,
  editable: editableProp,
  showGovernance,
}: {
  org: OrgRow;
  user: Pick<User, "id" | "siteRole">;
  staff: boolean;
  canDeleteOrg?: boolean;
  sectors: Sector[];
  defaultPolicyBySector: PolicyBySector;
  editable?: boolean;
  showGovernance?: boolean;
}) {
  const editable = editableProp ?? canEditEmployerOrg(user, org);

  return (
    <div className="space-y-4 text-sm">
      <p className="text-white font-medium">{org.displayName}</p>
      {editable ? (
        <EmployerOrgEditForm
          orgId={org.id}
          sectors={sectors}
          defaultPolicyBySector={defaultPolicyBySector}
          initial={{
            displayName: org.displayName,
            legalName: org.legalName,
            addressRp: org.addressRp,
            defaultSectorId: org.defaultSectorId,
            legalForm: org.legalForm,
            compensationPolicy: org.compensationPolicy,
            representativeName: org.representativeName,
            ibanPro: org.ibanPro ? formatSaIbanDisplay(org.ibanPro) : "",
            bankAccountHolder: org.bankAccountHolder ?? "",
          }}
        />
      ) : (
        <dl className="grid gap-2 text-xs text-[var(--scorp-muted)] sm:grid-cols-2">
          <div>
            <dt>Raison sociale</dt>
            <dd className="text-white">{org.legalName}</dd>
          </div>
          <div>
            <dt>Adresse</dt>
            <dd className="text-white whitespace-pre-wrap">{org.addressRp}</dd>
          </div>
          <div>
            <dt>Forme</dt>
            <dd className="text-white">{legalFormLabelFr(org.legalForm)}</dd>
          </div>
          <div>
            <dt>Signataire</dt>
            <dd className="text-white">{org.representativeName}</dd>
          </div>
          <div>
            <dt>Secteur / politique</dt>
            <dd className="text-white">
              {sectorLabelFr(org.defaultSectorId)} · {compensationPolicyLabelFr(org.compensationPolicy)}
            </dd>
          </div>
        </dl>
      )}
      <p className="text-xs">
        {org.ownerUserId ? (
          <span className="text-[var(--scorp-muted)]">Patron assigné</span>
        ) : (
          <span className="text-amber-200/90">Patron à assigner</span>
        )}
        {org.clientRecordId ? (
          <>
            {" "}
            ·{" "}
            <Link className="scorp-link" href={`/portal/clients/${org.clientRecordId}`}>
              Dossier client
            </Link>
          </>
        ) : null}
      </p>
      {editable ? (
        <>
          <EmployerOrgLogoUpload
            orgId={org.id}
            hasLogo={Boolean(org.logoStorageKey)}
            logoVersion={org.logoStorageKey}
          />
          <EmployerOrgSignatureUpload
            orgId={org.id}
            hasSignature={Boolean(org.representativeSignatureStorageKey)}
            signatureVersion={org.representativeSignatureStorageKey}
          />
          {staff ? (
            <EmployerOrgThemeToggles orgId={org.id} initialOverride={(org.contractThemeJson as object) ?? null} />
          ) : null}
        </>
      ) : null}
      {showGovernance ? (
        <>
          <OrgPendingClaimsPanel orgId={org.id} />
          <OrgGovernancePanel orgId={org.id} orgDisplayName={org.displayName} ownerUserId={org.ownerUserId} />
        </>
      ) : null}
      {canDeleteOrg ? <EmployerOrgDeletePanel orgId={org.id} displayName={org.displayName} /> : null}
    </div>
  );
}