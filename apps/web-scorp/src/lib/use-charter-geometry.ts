"use client";

import { useCallback, useLayoutEffect, useState, type RefObject } from "react";
import type { LinkGeometry, LinkPoint } from "@/lib/charter-constellation";

export function useCharterGeometry(
  skyRef: RefObject<HTMLDivElement | null>,
  hubRef: RefObject<HTMLElement | null>,
  tokenRefs: RefObject<(HTMLSpanElement | null)[]>,
  activeIndex: number,
) {
  const [geometry, setGeometry] = useState<LinkGeometry | null>(null);

  const measure = useCallback(() => {
    const sky = skyRef.current;
    const hub = hubRef.current;
    if (!sky || !hub) return;

    const skyRect = sky.getBoundingClientRect();
    if (skyRect.width <= 0 || skyRect.height <= 0) return;

    const toPercent = (clientX: number, clientY: number): LinkPoint => ({
      x: ((clientX - skyRect.left) / skyRect.width) * 100,
      y: ((clientY - skyRect.top) / skyRect.height) * 100,
    });

    const hubRect = hub.getBoundingClientRect();
    const hubPoint = toPercent(hubRect.left + hubRect.width / 2, hubRect.top + hubRect.height / 2);

    const tokens = tokenRefs.current.map((el) => {
      if (!el) return hubPoint;
      const rect = el.getBoundingClientRect();
      return toPercent(rect.left + rect.width / 2, rect.top + rect.height / 2);
    });

    setGeometry({ hub: hubPoint, tokens });
  }, [hubRef, skyRef, tokenRefs]);

  useLayoutEffect(() => {
    measure();

    const sky = skyRef.current;
    if (!sky) return;

    const observer = new ResizeObserver(() => measure());
    observer.observe(sky);
    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure, activeIndex, skyRef]);

  return { geometry, measure };
}
