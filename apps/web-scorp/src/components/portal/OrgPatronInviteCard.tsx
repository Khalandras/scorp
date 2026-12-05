import { PortalInviteStaffPanel } from "@/components/portal/PortalInviteStaffPanel";
import { facadeInvitation } from "@/content/facade";

type Props = {
  employerOrgId: string;
  orgDisplayName: string;
};

export function OrgPatronInviteCard({ employerOrgId, orgDisplayName }: Props) {
  return (
    <div className="portal-card mb-6 border border-amber-900/40 bg-amber-950/20 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-amber-200/90">
        {facadeInvitation.staffEmployerNoOwnerBadge}
      </p>
      <PortalInviteStaffPanel
        kind="EMPLOYER_OWNER"
        employerOrgId={employerOrgId}
        orgDisplayName={orgDisplayName}
      />
    </div>
  );
}