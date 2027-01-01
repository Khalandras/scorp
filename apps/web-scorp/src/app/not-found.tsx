import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/content/brand";

export const metadata: Metadata = { title: "Page introuvable" };

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--scorp-bg)] px-4 py-12 text-center text-[var(--scorp-text)]">
      <p className="text-sm font-medium uppercase tracking-[0.3em] text-[var(--scorp-gold)]">
        {brand.shortName} · 404
      </p>
      <h1 className="font-display mt-6 text-[clamp(2.25rem,6vw,3.75rem)] font-medium leading-[1.1] text-white">
        Pièce introuvable
      </h1>
      <p className="mt-5 max-w-md text-base leading-relaxed text-[var(--scorp-muted)] md:text-lg">
        Cette page n&apos;existe pas, a été déplacée, ou son accès est réservé.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="scorp-btn-primary">
          Retour à l&apos;accueil
        </Link>
        <Link href="/contact" className="scorp-btn-ghost">
          Nous joindre
        </Link>
      </div>
    </main>
  );
}
