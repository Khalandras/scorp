"use client";

import Link from "next/link";
import { useState } from "react";
import type { SiteRole } from "@khalandras/db-scorp";
import { SiteRole as SiteRoleEnum } from "@khalandras/db-scorp";
import { hasMinRole } from "@/lib/site-role";
import type { MatterListSearchParams, MatterListSort } from "@/lib/matter-list-query";

type MatterToolbarUser = {
  id: string;
  siteRole: SiteRole;
  isCeo: boolean;
  khandralasModerator: boolean;
};

function canViewAllMatters(user: MatterToolbarUser): boolean {
  if (user.isCeo || user.khandralasModerator) return true;
  return hasMinRole(user.siteRole, SiteRoleEnum.MANAGER);
}

function isStaffMatterUser(user: MatterToolbarUser): boolean {
  return hasMinRole(user.siteRole, SiteRoleEnum.ASSISTANT);
}

type Props = {
  user: MatterToolbarUser;
  params: MatterListSearchParams;
  sort: MatterListSort;
};

export function MattersToolbar({ user, params }: Props) {
  const staff = isStaffMatterUser(user);
  const [advancedOpen, setAdvancedOpen] = useState(false);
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

      <button
        type="button"
        className="text-xs text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
        onClick={() => setAdvancedOpen((v) => !v)}
      >
        {advancedOpen ? "Masquer les filtres serveur" : "Filtres avancés (serveur)"}
      </button>

      {advancedOpen ? (
        <form method="get" className="flex flex-wrap items-end gap-3 border-t border-white/10 pt-4 text-sm">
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
              <option value="COMMIS_OFFICE">Commis d&apos;office</option>
              <option value="RETAINER">Honoraires</option>
              <option value="REFERRAL">Recommandation</option>
              <option value="INTERNAL">Interne</option>
              <option value="OTHER">Autre</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-[var(--scorp-muted)]">Statut</span>
            <select name="status" defaultValue={params.status ?? ""} className="w-auto">
              <option value="">Tous</option>
              <option value="OPEN">Ouvert</option>
              <option value="SUSPENDED">Suspendu</option>
              <option value="CLOSED">Clôturé</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-[var(--scorp-muted)]">Assigné</span>
            <select name="assigned" defaultValue={assigned} className="w-auto">
              <option value="me">Mes assignations</option>
              {canViewAllMatters(user) ? <option value="all">Tous les dossiers</option> : null}
            </select>
          </label>
          <label className="flex items-center gap-2 self-end pb-1 text-xs">
            <input type="checkbox" name="fav" value="1" defaultChecked={params.fav === "1"} />
            <span className="text-[var(--scorp-muted)]">Favoris</span>
          </label>
          <button type="submit" className="scorp-link text-xs">
            Recharger la liste
          </button>
          <Link href="/portal/matters" className="text-xs text-[var(--scorp-muted)]">
            Réinitialiser
          </Link>
        </form>
      ) : null}
    </div>
  );
}

function ActionRowButtons({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-3">{children}</div>;
}