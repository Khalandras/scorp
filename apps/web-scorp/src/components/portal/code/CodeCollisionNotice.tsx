import { workLabel } from "@/lib/legal/works";

export function CodeCollisionNotice({
  reference,
  workKeys,
}: {
  reference: string;
  workKeys: string[];
}) {
  if (workKeys.length < 2) return null;
  return (
    <p className="portal-card mt-4 border-[color-mix(in_srgb,var(--scorp-gold)_45%,var(--portal-border))] p-4 text-sm text-[var(--scorp-text)]">
      Plusieurs articles correspondent à <strong className="text-[var(--scorp-gold)]">{reference}</strong> selon
      l&apos;ouvrage ({workKeys.map((k) => workLabel(k)).join(" · ")}). L&apos;ordre d&apos;affichage reflète la
      priorité cabinet (pénal et procédure en tête). Choisissez la fiche adaptée au dossier.
    </p>
  );
}