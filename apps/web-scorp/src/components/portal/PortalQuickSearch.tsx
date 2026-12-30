"use client";

import { useRouter } from "next/navigation";
import { pathWithCefSess } from "@/lib/portal/cef-sess-client";

export function PortalQuickSearch() {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.push(pathWithCefSess("/portal/matters"))}
      className="portal-quick-search hidden max-w-md flex-1 truncate rounded-full border border-[color-mix(in_srgb,var(--portal-border)_90%,transparent)] bg-[color-mix(in_srgb,var(--portal-surface)_90%,transparent)] px-3 py-1 text-left text-xs text-[var(--scorp-muted)] hover:border-[var(--portal-cyber-accent-dim)] md:block"
    >
      Rechercher un dossier, client, acte…
    </button>
  );
}