import { PortalCyberEffects } from "@/components/portal/PortalCyberEffects";
import { PortalShell } from "@/components/portal/PortalShell";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalCyberEffects>
      <PortalShell>{children}</PortalShell>
    </PortalCyberEffects>
  );
}
