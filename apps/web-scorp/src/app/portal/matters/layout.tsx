import { Suspense } from "react";
import { PortalQuickPeek } from "@/components/portal/PortalQuickPeek";

export default function MattersLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <PortalQuickPeek />
      </Suspense>
      {children}
    </>
  );
}