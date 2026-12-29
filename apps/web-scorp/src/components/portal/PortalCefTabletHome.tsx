import Link from "next/link";
import { resolveDisplayName } from "@/lib/scorp-user-presentation";
import { requireUser } from "@/lib/session";
import { brand } from "@/content/brand";

/** Accueil portail minimal (CEF FiveM, sans fades ni grille lourde). */
export async function PortalCefTabletHome() {
  const { session, user } = await requireUser();
  const name = resolveDisplayName(user, session);

  return (
    <div className="portal-cef-tablet-home">
      <p className="portal-cef-tablet-home__kicker">{brand.shortName}</p>
      <h1 className="portal-cef-tablet-home__title">Bienvenue, {name}</h1>
      <p className="portal-cef-tablet-home__lead">Terminal tablette · accès rapide</p>
      <nav className="portal-cef-tablet-home__nav" aria-label="Accès portail">
        <Link href="/portal/matters" className="portal-cef-tablet-home__link">
          Dossiers
        </Link>
        <Link href="/portal/inbox" className="portal-cef-tablet-home__link">
          Messagerie
        </Link>
        <Link href="/portal/compte" className="portal-cef-tablet-home__link">
          Mon compte
        </Link>
        <Link href="/portal" className="portal-cef-tablet-home__link portal-cef-tablet-home__link--muted">
          Portail complet
        </Link>
      </nav>
    </div>
  );
}