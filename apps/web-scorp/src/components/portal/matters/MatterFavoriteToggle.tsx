"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function MatterFavoriteToggle({
  matterId,
  initialFavorite,
}: {
  matterId: string;
  initialFavorite: boolean;
}) {
  const router = useRouter();
  const [favorite, setFavorite] = useState(initialFavorite);
  const [busy, setBusy] = useState(false);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    const method = favorite ? "DELETE" : "POST";
    const res = await fetch(`/api/portal/matters/${matterId}/favorite`, { method });
    setBusy(false);
    if (!res.ok) return;
    setFavorite(!favorite);
    router.refresh();
  }

  return (
    <button
      type="button"
      className={`text-sm leading-none ${favorite ? "text-[var(--scorp-gold)]" : "text-white/40 hover:text-white/70"}`}
      aria-label={favorite ? "Retirer des favoris" : "Ajouter aux favoris"}
      disabled={busy}
      onClick={toggle}
    >
      {favorite ? "★" : "☆"}
    </button>
  );
}