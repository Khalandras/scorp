"use client";

import { useEffect, useState } from "react";

/** R3F frameloop : arrêt rendu quand l’onglet est masqué. */
export function useCanvasFrameloop(): "always" | "never" {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const apply = () => setVisible(document.visibilityState === "visible");
    apply();
    document.addEventListener("visibilitychange", apply);
    return () => document.removeEventListener("visibilitychange", apply);
  }, []);

  return visible ? "always" : "never";
}

export function useCapDpr(): number {
  const [dpr, setDpr] = useState(1);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const apply = () => {
      const raw = window.devicePixelRatio || 1;
      setDpr(mq.matches ? Math.min(raw, 1.5) : Math.min(raw, 2));
    };
    apply();
    mq.addEventListener("change", apply);
    window.addEventListener("resize", apply);
    return () => {
      mq.removeEventListener("change", apply);
      window.removeEventListener("resize", apply);
    };
  }, []);

  return dpr;
}