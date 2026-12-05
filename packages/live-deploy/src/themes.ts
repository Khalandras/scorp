import type { SiteHost } from "@khalandras/site/hosts";
import type { CSSProperties } from "react";

export type LiveDeployTheme = {
  productLabel: string;
  bar: CSSProperties;
  buttonPrimary: CSSProperties;
  buttonSecondary: CSSProperties;
};

const baseBar: CSSProperties = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  zIndex: 9999,
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "center",
  gap: "0.75rem",
  padding: "0.65rem 1rem",
  fontSize: "0.875rem",
  lineHeight: 1.35,
  boxShadow: "0 4px 24px rgba(0,0,0,0.25)",
};

const btn = (bg: string, color: string, border?: string): CSSProperties => ({
  cursor: "pointer",
  border: border ?? "none",
  borderRadius: "6px",
  padding: "0.4rem 0.85rem",
  fontSize: "0.8125rem",
  fontWeight: 600,
  background: bg,
  color,
});

export const LIVE_DEPLOY_THEMES: Record<SiteHost, LiveDeployTheme> = {
  apex: {
    productLabel: "Khalandras",
    bar: {
      ...baseBar,
      background: "linear-gradient(90deg, #1e293b 0%, #0f172a 100%)",
      color: "#f1f5f9",
      borderBottom: "1px solid #334155",
    },
    buttonPrimary: btn("#f59e0b", "#0f172a"),
    buttonSecondary: btn("transparent", "#94a3b8", "1px solid #475569"),
  },
  nox: {
    productLabel: "NÖX",
    bar: {
      ...baseBar,
      background: "#12101a",
      color: "#e8e4f0",
      borderBottom: "1px solid #3d3550",
    },
    buttonPrimary: btn("#c9a227", "#12101a"),
    buttonSecondary: btn("transparent", "#a89bb8", "1px solid #4a4058"),
  },
  vox: {
    productLabel: "Vox",
    bar: {
      ...baseBar,
      background: "#0c1220",
      color: "#e2e8f0",
      borderBottom: "1px solid #1e3a5f",
    },
    buttonPrimary: btn("#38bdf8", "#0c1220"),
    buttonSecondary: btn("transparent", "#94a3b8", "1px solid #334155"),
  },
  forge: {
    productLabel: "Forge",
    bar: {
      ...baseBar,
      background: "#1c1917",
      color: "#fafaf9",
      borderBottom: "1px solid #44403c",
    },
    buttonPrimary: btn("#a8a29e", "#1c1917"),
    buttonSecondary: btn("transparent", "#d6d3d1", "1px solid #57534e"),
  },
  asgard: {
    productLabel: "Asgard",
    bar: {
      ...baseBar,
      background: "#111827",
      color: "#f3f4f6",
      borderBottom: "1px solid #374151",
    },
    buttonPrimary: btn("#6366f1", "#fff"),
    buttonSecondary: btn("transparent", "#9ca3af", "1px solid #4b5563"),
  },
  guildhub: {
    productLabel: "GuildHub",
    bar: {
      ...baseBar,
      background: "#0f1419",
      color: "#e6edf3",
      borderBottom: "1px solid #30363d",
    },
    buttonPrimary: btn("#2ea043", "#0f1419"),
    buttonSecondary: btn("transparent", "#8b949e", "1px solid #484f58"),
  },
  scorp: {
    productLabel: "S·CORP.",
    bar: {
      ...baseBar,
      background: "#0a0a0c",
      color: "#e4e4e7",
      borderBottom: "1px solid #27272a",
    },
    buttonPrimary: btn("#d4af37", "#0a0a0c"),
    buttonSecondary: btn("transparent", "#a1a1aa", "1px solid #3f3f46"),
  },
  culte: {
    productLabel: "Brief Sinclair",
    bar: {
      ...baseBar,
      background: "linear-gradient(90deg, #1a1510 0%, #0d0a08 100%)",
      color: "#e8dcc8",
      borderBottom: "1px solid #3d3228",
    },
    buttonPrimary: btn("#8b6914", "#f5efe6"),
    buttonSecondary: btn("transparent", "#b8a88a", "1px solid #4a4035"),
  },
  wirepot: {
    productLabel: "WIREPOT",
    bar: {
      ...baseBar,
      background: "linear-gradient(90deg, #0a0f12 0%, #030405 100%)",
      color: "#00f0d0",
      borderBottom: "1px solid #1a3d36",
    },
    buttonPrimary: btn("#00f0d0", "#030405"),
    buttonSecondary: btn("transparent", "#ff2a6d", "1px solid #5c2035"),
  },
};

export function getLiveDeployTheme(host: SiteHost): LiveDeployTheme {
  return LIVE_DEPLOY_THEMES[host] ?? LIVE_DEPLOY_THEMES.apex;
}