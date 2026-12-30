"use client";

import { useScorpTabletViewport } from "@/lib/portal/use-scorp-tablet-viewport";

export function portalShellTabletClass(tablet: boolean): string {
  return tablet ? "portal-shell--tablet" : "";
}

export function usePortalShellTabletClass(): string {
  return portalShellTabletClass(useScorpTabletViewport());
}