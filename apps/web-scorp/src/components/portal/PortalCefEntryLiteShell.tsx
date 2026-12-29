import type { ReactNode } from "react";
import { CefPortalSessionBridge } from "@/components/portal/CefPortalSessionBridge";
import { PortalCefPaintFallbackLink } from "@/components/portal/PortalCefPaintFallbackLink";

/** 1er paint tablette sur /portal/cef-entry sans chrome PortalShell complet. */
export function PortalCefEntryLiteShell({ children }: { children: ReactNode }) {
  return (
    <div
      className="portal-cef-entry-lite"
      style={{ minHeight: "100vh", background: "#030405", color: "#e8e4dc" }}
    >
      <CefPortalSessionBridge />
      {children}
      <div style={{ padding: "var(--fib-space-3)", textAlign: "center" }}>
        <PortalCefPaintFallbackLink />
      </div>
    </div>
  );
}