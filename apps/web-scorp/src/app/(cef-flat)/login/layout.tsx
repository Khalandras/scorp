import type { ReactNode } from "react";
import { CefPortalSessionBridge } from "@/components/portal/CefPortalSessionBridge";

export default function CefFlatLoginLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <CefPortalSessionBridge />
      {children}
    </>
  );
}