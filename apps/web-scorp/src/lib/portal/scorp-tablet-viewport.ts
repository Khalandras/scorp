/**
 * Référence viewport tablette FiveM (capture IG 2026-12-17).
 * HUD jeu en 1920×1080 ; zone web CEF = innerWidth/innerHeight côté client.
 * Ajuster après mesure sur /login/cef-probe si le script jeu change la taille DUI.
 */
export const SCORP_TABLET_VIEWPORT_REF = {
  /** Résolution écran jeu au moment de la capture */
  gameDisplayPx: { width: 1920, height: 1080 },
  /**
   * Estimation zone contenu web (sans chrome HUD tablette jeu).
   * À remplacer par window.innerWidth / innerHeight mesurés en prod.
   */
  cefContentCssPx: { width: 1280, height: 720 },
  capturedAt: "2026-12-17",
  source: "screenshot_ledger_unlock_tablet",
} as const;