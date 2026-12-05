import Link from "next/link";
import { facadeLabels } from "@/content/facade";

export function ContactStrip() {
  return (
    <div className="scorp-marble-surface scorp-hud-panel scorp-hud-interactive scorp-hud-chroma-hover scorp-hud-chamfer flex flex-col gap-4 p-8 text-sm text-[var(--scorp-muted)] md:flex-row md:flex-wrap md:items-center md:justify-between">
      <p className="scorp-hud-pole-label w-full">COORD · CONTACT</p>
      <span>
        <span className="block font-medium text-white">Centrale S·CORP.</span>
        Composez la centrale ou utilisez le formulaire sur la page contact.
      </span>
      <span className="max-w-md">
        Correspondances confidentielles via l&apos;{facadeLabels.internalSpaceSecure}.
      </span>
      <Link href="/contact" className="scorp-btn-ghost shrink-0 text-center">
        Nous joindre
      </Link>
    </div>
  );
}
