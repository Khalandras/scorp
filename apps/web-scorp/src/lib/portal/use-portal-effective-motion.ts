"use client";

import { usePortalShellSkipMotion } from "@/components/portal/PortalShellMotionContext";

/** Motion autorisée pour animations portail (hors reduced / CEF / préférence figée). */
export function usePortalEffectiveMotion(): boolean {
  return !usePortalShellSkipMotion();
}