import Link from "next/link";
import { Suspense } from "react";
import { MattersLiveSearch } from "@/components/portal/matters/MattersLiveSearch";
import { canViewAllMatters, isStaffMatterUser, type MatterAccessUser } from "@/lib/matter-access";
import { matterOriginLabel, matterStatusLabel } from "@/lib/matter-labels";
import type { MatterListSearchParams, MatterListSort } from "@/lib/matter-list-query";
import type { MatterOrigin, MatterStatus } from "@khalandras/db-scorp";

type Props = {
  user: MatterAccessUser;
  params: MatterListSearchParams;
  sort: MatterListSort;
};

export function MattersToolbar({ user, params, sort }: Props) {
  const staff = isStaffMatterUser(user);
  if (!staff) return null;

  const assignedDefault = canViewAllMatters(user) ? "all" : "me";
  const assigned = params.assigned ?? assignedDefault;

  return (
    <div className="portal-card portal-card--holo mt-4 space-y-4 p-4">
      <ActionRowButtons>
        <Link href="/portal/matters/new?mode=commis" className="scorp-btn-primary px-4 py-2 text-sm">
          Intervention immédiate
        </Link>
        <Link
          href="/portal/matters/new?mode=standard"
          className="rounded border border-[var(--scorp-border)] px-4 py-2 text-sm text-white"
        >
          Nouveau dossier
        </Link>
        <Link
          href="/portal/matters?type=CONSEIL&employment=1&assigned=all"
          className="text-sm scorp-link self-center"
        >
          Conseil emploi
        </Link>
        {canViewAllMatters(user) ? (
          <Link href="/portal/tools/commis-bordereau" className="text-sm scorp-link self-center">
            Bordereau commis
          </Link>
        ) : null}
      </ActionRowButtons>

      <form method="get" className="flex flex-wrap items-end gap-3 text-sm">
        <Suspense fallback={<span className="text-xs text-[var(--scorp-muted)]">Recherche…</span>}>
          <MattersLiveSearch initialQ={params.q ?? ""} staffMode />
        </Suspense>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-[var(--scorp-muted)]">Type</span>
          <select name="type" defaultValue={params.type ?? ""} className="w-auto">
            <option value="">Tous</option>
            <option value="PENAL">Pénal</option>
            <option value="AFFAIRES">Affaires</option>
            <option value="CONSEIL">Conseil</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-[var(--scorp-muted)]">Origine</span>
          <select name="origin" defaultValue={params.origin ?? ""} className="w-auto">
            <option value="">Toutes</option>
            {(Object.keys(matterOriginLabel) as MatterOrigin[]).map((k) => (
              <option key={k} value={k}>
                {matterOriginLabel[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-[var(--scorp-muted)]">Statut</span>
          <select name="status" defaultValue={params.status ?? ""} className="w-auto">
            <option value="">Tous</option>
            {(Object.keys(matterStatusLabel) as MatterStatus[]).map((k) => (
              <option key={k} value={k}>
                {matterStatusLabel[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-[var(--scorp-muted)]">Assigné</span>
          <select name="assigned" defaultValue={assigned} className="w-auto">
            <option value="me">Mes assignations</option>
            {canViewAllMatters(user) ? <option value="all">Tous les dossiers</option> : null}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-[var(--scorp-muted)]">Ancienneté</span>
          <select name="age" defaultValue={params.age ?? ""} className="w-auto">
            <option value="">Toutes</option>
            <option value="7d">7 derniers jours</option>
            <option value="30d">8–30 jours</option>
            <option value="90d">1–3 mois</option>
            <option value="90d_plus">Plus de 3 mois</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-[var(--scorp-muted)]">Tri</span>
          <select name="sort" defaultValue={sort} className="w-auto">
            <option value="opened">Ouverture</option>
            <option value="deadline">Échéance</option>
            <option value="updated">Dernière maj</option>
          </select>
        </label>
        <label className="flex items-center gap-2 self-end pb-1 text-xs">
          <input type="checkbox" name="fav" value="1" defaultChecked={params.fav === "1"} />
          <span className="text-[var(--scorp-muted)]">Favoris</span>
        </label>
        <button type="submit" className="scorp-link text-xs">
          Appliquer
        </button>
        <Link href="/portal/matters" className="text-xs text-[var(--scorp-muted)]">
          Réinitialiser
        </Link>
      </form>
    </div>
  );
}

function ActionRowButtons({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-3">{children}</div>;
}
