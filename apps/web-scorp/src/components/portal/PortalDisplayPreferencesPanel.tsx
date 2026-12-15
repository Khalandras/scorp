"use client";

import { usePortalTabletAssist } from "@/components/portal/PortalTabletAssistProvider";

export function PortalDisplayPreferencesPanel() {
  const { enabled, setEnabled } = usePortalTabletAssist();

  return (
    <section className="portal-card p-4">
      <h2 className="font-display text-xl text-white">Affichage et saisie</h2>
      <p className="mt-2 text-sm text-[var(--scorp-muted)]">
        Mode tablette : zones tactiles plus hautes, défilement des champs lors de la saisie, masquage
        des barres flottantes pendant le clavier virtuel.
      </p>
      <label className="mt-4 flex min-h-[44px] cursor-pointer items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-1 h-5 w-5 shrink-0 accent-[var(--scorp-gold)]"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />
        <span>
          <span className="text-[var(--scorp-text)]">Assistance tactile tablette</span>
          <span className="mt-1 block text-xs text-[var(--scorp-muted)]">
            Préférence enregistrée sur cet appareil.
          </span>
        </span>
      </label>
    </section>
  );
}