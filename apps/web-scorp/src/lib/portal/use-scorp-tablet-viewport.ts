"use client";

import { useEffect, useState } from "react";
import { SCORP_TABLET_BP } from "@/lib/portal/scorp-tablet-breakpoints";
import { SCORP_TABLET_VIEWPORT_REF } from "@/lib/portal/scorp-tablet-viewport";

/** CEF tablette ou largeur layout tablette 768–1180. */
const TABLET_MAX_WIDTH_PX = Math.max(
  SCORP_TABLET_VIEWPORT_REF.cefContentCssPx.width + 40,
  SCORP_TABLET_BP.layoutMax,
);

export function useScorpTabletViewport(): boolean {
  const [tablet, setTablet] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${TABLET_MAX_WIDTH_PX}px)`);
    const update = () => setTablet(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return tablet;
}