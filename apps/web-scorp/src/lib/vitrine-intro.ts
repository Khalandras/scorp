export type VitrineIntroPhase = "off" | "sync" | "handshake" | "reveal" | "online";

export const INTRO_SESSION_KEY = "scorp-vitrine-intro-v1";
export const INTRO_FORCE_PARAM = "intro";

export const INTRO_MS = {
  handshake: 180,
  reveal: 520,
  online: 900,
  off: 1400,
} as const;

export function isHomePath(pathname: string): boolean {
  return pathname === "/";
}

export function hasIntroForceReplay(search: string): boolean {
  const v = new URLSearchParams(search).get(INTRO_FORCE_PARAM);
  return v === "1" || v === "true";
}

export function hasIntroPlayed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return Boolean(sessionStorage.getItem(INTRO_SESSION_KEY));
  } catch {
    return true;
  }
}

export function markIntroPlayed(): void {
  try {
    sessionStorage.setItem(INTRO_SESSION_KEY, "1");
  } catch {
    /* ignore */
  }
}

export function shellClassForPhase(phase: VitrineIntroPhase): string {
  if (phase === "off") return "";
  return `scorp-vitrine-shell--intro-${phase}`;
}

export function readoutPhaseActive(phase: VitrineIntroPhase): boolean {
  return phase === "reveal" || phase === "online";
}
