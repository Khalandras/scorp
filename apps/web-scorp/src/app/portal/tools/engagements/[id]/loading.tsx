import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { PortalLoadingSkeleton } from "@/components/portal/PortalLoadingSkeleton";

export default function EngagementEditorLoading() {
  return (
    <PortalPageFrame title="Mandat cabinet" kicker="Chargement">
      <PortalLoadingSkeleton />
    </PortalPageFrame>
  );
}