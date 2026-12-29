"use client";

import { useEffect, useState } from "react";

/**
 * Bandeau bas de page tant que le client ne s&apos;hydrate pas (chunks CEF absents).
 * Disparaît dès que ce bundle s&apos;exécute.
 */
export function PortalCefHydrationFallback() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setVisible(false);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 2147483646,
        padding: "0.65rem 1rem",
        textAlign: "center",
        background: "#030405",
        borderTop: "1px solid #1a1c22",
        fontFamily: "system-ui, sans-serif",
        fontSize: "0.8rem",
      }}
    >
      <a
        href="/portal"
        style={{
          color: "#c9a962",
          textDecoration: "underline",
          textUnderlineOffset: "3px",
        }}
      >
        Écran figé ? Recharger le portail
      </a>
    </div>
  );
}