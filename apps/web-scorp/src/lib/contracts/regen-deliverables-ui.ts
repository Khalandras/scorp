export type RegenDeliverablesApiBody = {
  ok?: boolean;
  error?: string;
  errorCode?: string;
  skippedRaster?: boolean;
  sheetRasterStatus?: string;
  pdfUpdatedAt?: string;
  updatedAt?: string | Date;
  skippedMultiPage?: boolean;
  pageCount?: number;
  fichePageCount?: number;
  publicPageUrls?: string[];
  publicFullPageUrls?: string[];
  printerFicheUrl?: string;
  printerFullUrl?: string;
  message?: string;
};

export type RegenDeliverablesUiMessage = {
  tone: "error" | "success" | "partial";
  text: string;
};

export function formatRegenDeliverablesMessage(
  httpStatus: number,
  data: RegenDeliverablesApiBody,
): RegenDeliverablesUiMessage {
  if (httpStatus === 401) {
    return { tone: "error", text: "Session expirée. Reconnectez-vous puis réessayez." };
  }
  if (httpStatus === 403 || data.error === "forbidden") {
    return {
      tone: "error",
      text: "Droits insuffisants pour régénérer les livrables de ce contrat.",
    };
  }
  if (httpStatus === 404 || data.error === "not_found") {
    return { tone: "error", text: "Contrat introuvable." };
  }
  if (httpStatus === 400 && data.error === "not_final") {
    return { tone: "error", text: "Seuls les contrats finalisés peuvent être régénérés." };
  }

  const rasterFailed =
    httpStatus === 503 ||
    data.errorCode === "raster_failed" ||
    data.skippedRaster === true ||
    data.ok === false;

  if (rasterFailed) {
    return {
      tone: "error",
      text:
        data.message ??
        "Régénération impossible (Chromium ou poppler indisponible). Les fichiers précédents sont conservés.",
    };
  }

  if (!httpStatus || httpStatus >= 500) {
    return {
      tone: "error",
      text: "Le serveur n’a pas répondu à temps ou est indisponible. Réessayez dans un instant.",
    };
  }

  if (!httpStatus || (httpStatus >= 400 && httpStatus < 500)) {
    return {
      tone: "error",
      text: data.message ?? `Régénération refusée (HTTP ${httpStatus}).`,
    };
  }

  const parts: string[] = [];
  if (data.sheetRasterStatus === "PARTIAL" || !data.pdfUpdatedAt) {
    parts.push("Images mises à jour.");
    if (!data.pdfUpdatedAt) {
      parts.push("Le PDF n’a pas été regénéré : la bannière « ancien modèle » peut rester affichée.");
    } else {
      parts.push("Certains livrables restent partiels.");
    }
    if (data.skippedMultiPage) parts.push("Une seule image (pdftoppm absent).");
    else if (data.pageCount) parts.push(`Contrat complet : ${data.pageCount} page(s).`);
    return { tone: "partial", text: parts.join(" ") };
  }

  parts.push("Livrables mis à jour (images et PDF).");
  if (data.skippedMultiPage) parts.push("Une seule image (pdftoppm absent).");
  else if (data.pageCount) parts.push(`${data.pageCount} page(s).`);
  return { tone: "success", text: parts.join(" ") };
}

export function deliverableUrlWithCacheBust(url: string, versionToken: string | null): string {
  if (!versionToken) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}v=${encodeURIComponent(versionToken)}`;
}

export function deliverablesVersionToken(
  sheetUpdatedAt: string | null,
  pdfUpdatedAt: string | null,
): string | null {
  const candidates = [sheetUpdatedAt, pdfUpdatedAt].filter(Boolean) as string[];
  if (candidates.length === 0) return null;
  let max = 0;
  for (const iso of candidates) {
    const t = new Date(iso).getTime();
    if (!Number.isNaN(t) && t > max) max = t;
  }
  return max > 0 ? String(max) : null;
}