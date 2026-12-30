"use client";

import { useEffect, useState } from "react";
import { isScorpCefBrowser } from "@/lib/scorp-cef-client";
import { SCORP_TABLET_VIEWPORT_REF } from "@/lib/portal/scorp-tablet-viewport";

const TABLET_MAX_WIDTH_PX = SCORP_TABLET_VIEWPORT_REF.cefContentCssPx.width + 40;

function isTabletWidthNow(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(`(max-width: ${TABLET_MAX_WIDTH_PX}px)`).matches;
}

/** CEF FiveM : pas de fades qui restent à opacity 0 si les animations CSS ne partent pas. */
export function useScorpPortalSkipMotion(): boolean {
  const [skip, setSkip] = useState(
    () => isScorpCefBrowser() || isTabletWidthNow(),
  );

  useEffect(() => {
    if (isScorpCefBrowser()) {
      setSkip(true);
      return;
    }
    const mq = window.matchMedia(`(max-width: ${TABLET_MAX_WIDTH_PX}px)`);
    const update = () => setSkip(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return skip;
}