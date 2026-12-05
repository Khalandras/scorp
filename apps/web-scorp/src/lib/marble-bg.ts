/** Veines marbre légères (data-URI), partagé CSS et OG. */
export const MARBLE_VEIN_SVG = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" preserveAspectRatio="none">
  <path d="M0 120 Q80 60 200 100 T400 80" fill="none" stroke="#2e3238" stroke-width="0.8" opacity="0.35"/>
  <path d="M0 220 Q120 180 240 240 T400 200" fill="none" stroke="#3a3f48" stroke-width="0.6" opacity="0.28"/>
  <path d="M40 0 Q100 80 60 200 T80 400" fill="none" stroke="#252830" stroke-width="0.7" opacity="0.32"/>
  <path d="M320 0 Q280 120 340 260 T300 400" fill="none" stroke="#2a2f37" stroke-width="0.5" opacity="0.25"/>
</svg>`);

export const marbleVeinUrl = `url("data:image/svg+xml,${MARBLE_VEIN_SVG}")`;

export const MARBLE_OG_STROKE = "#2e3238";
