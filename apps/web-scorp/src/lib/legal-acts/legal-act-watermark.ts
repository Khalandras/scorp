import { escapeHtml } from "@/lib/html-escape";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";

export const WATERMARK_PRESET_LABELS: Record<string, string> = {
  none: "Aucun",
  confidentiel: "CONFIDENTIEL",
  copie: "COPIE",
  brouillon: "BROUILLON · NON CERTIFIÉ",
  secret_professionnel: "SECRET PROFESSIONNEL",
  usage_interne: "USAGE INTERNE S·CORP.",
  personnalise: "Personnalisé",
};

const DRAFT_AUTO_LABEL = "BROUILLON · NON CERTIFIÉ";
/** Répété sur toute la hauteur ; le surplus est masqué par le cadre. */
const REPEAT_TOPS_PX = Array.from({ length: 16 }, (_, i) => 330 + i * 400);
const CUSTOM_MAX_LEN = 40;

/** Opacité en pourcentage. */
export const WATERMARK_OPACITY = { min: 10, max: 60, default: 30 } as const;

export function resolveWatermarkOpacity(value: unknown): number {
  const n = typeof value === "number" ? value : Number.NaN;
  if (!Number.isFinite(n)) return WATERMARK_OPACITY.default;
  return Math.round(Math.min(WATERMARK_OPACITY.max, Math.max(WATERMARK_OPACITY.min, n)));
}

export function resolveWatermarkLabel(
  params: ProcedureActParams,
  options?: { isDraftPreview?: boolean },
): string | null {
  if (params.watermarkEnabled) {
    const preset = String(params.watermarkPreset ?? "none");
    const label =
      preset === "personnalise"
        ? String(params.watermarkCustomText ?? "").trim().slice(0, CUSTOM_MAX_LEN)
        : preset === "none"
          ? ""
          : WATERMARK_PRESET_LABELS[preset];
    if (label) return label;
  }
  if (options?.isDraftPreview) return DRAFT_AUTO_LABEL;
  return null;
}

export function buildWatermarkOverlayHtml(label: string, opacity?: unknown): string {
  const text = escapeHtml(label.toUpperCase());
  const marks = REPEAT_TOPS_PX.map(
    (top) => `<span class="act-watermark-text" style="top:${top}px">${text}</span>`,
  ).join("");
  return `<div class="act-watermark" style="opacity:${resolveWatermarkOpacity(opacity) / 100}" aria-hidden="true">${marks}</div>`;
}