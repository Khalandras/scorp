"use client";

import type { SiteHost } from "@khalandras/site/hosts";
import { getLiveDeployTheme } from "./themes";
import { hardReload } from "./hard-reload";

type Props = {
  siteHost: SiteHost;
  visible: boolean;
  chunkStale: boolean;
  onSnooze: () => void;
};

export function LiveDeployBanner({ siteHost, visible, chunkStale, onSnooze }: Props) {
  if (!visible) return null;

  const theme = getLiveDeployTheme(siteHost);
  const title = chunkStale
    ? "Le site a été mis à jour"
    : "Nouvelle version disponible";
  const body = chunkStale
    ? "Cette page ne peut plus charger les fichiers de l’ancienne version. Actualisez pour continuer."
    : `Une mise à jour de ${theme.productLabel} est prête. Actualisez pour en profiter.`;

  return (
    <div role="status" aria-live="polite" style={theme.bar}>
      <span style={{ flex: "1 1 12rem", textAlign: "center" }}>
        <strong>{title}</strong>
        <span style={{ display: "block", opacity: 0.9, marginTop: "0.15rem" }}>{body}</span>
      </span>
      <button type="button" style={theme.buttonPrimary} onClick={() => void hardReload()}>
        Actualiser
      </button>
      {!chunkStale ? (
        <button type="button" style={theme.buttonSecondary} onClick={onSnooze}>
          Plus tard
        </button>
      ) : null}
    </div>
  );
}