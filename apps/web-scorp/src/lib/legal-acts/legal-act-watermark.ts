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
const CUSTOM_MAX_LEN = 40;

export function resolveWatermarkLabel(
  params: ProcedureActParams,
  options?: { isDraftPreview?: boolean },
): string | null {
  if (params.watermarkEnabled) {
    const preset = String(params.watermarkPreset ?? "none");
    if (preset === "none") return null;
    if (preset === "personnalise") {
      const custom = String(params.watermarkCustomText ?? "").trim().slice(0, CUSTOM_MAX_LEN);
      return custom || null;
    }
    return WATERMARK_PRESET_LABELS[preset] ?? null;
  }
  if (options?.isDraftPreview) return DRAFT_AUTO_LABEL;
  return null;
}

export function buildWatermarkOverlayHtml(label: string): string {
  const text = escapeHtml(label.toUpperCase());
  return `<div class="act-watermark" aria-hidden="true"><span class="act-watermark-text">${text}</span></div>`;
}