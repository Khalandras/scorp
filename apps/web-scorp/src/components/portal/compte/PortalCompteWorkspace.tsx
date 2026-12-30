"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";
import { ProfileAvatarEditor } from "@/components/portal/ProfileAvatarEditor";
import { PortalAccountSecurityPanel } from "@/components/portal/PortalAccountSecurityPanel";
import { InboxThreadPanel } from "@/components/portal/inbox/InboxThreadPanel";
import { PortalCompteCabinetForm } from "@/components/portal/compte/PortalCompteCabinetForm";
import { PortalCompteAccessCard } from "@/components/portal/compte/PortalCompteAccessCard";
import type { CompteAvatarSourceLabel } from "@/lib/portal/compte-avatar-source";
import { SiteRole } from "@khalandras/db-scorp";

type TabId = "profil" | "cabinet" | "echanges";

const TABS: { id: TabId; label: string }[] = [
  { id: "profil", label: "Profil & sécurité" },
  { id: "cabinet", label: "Cabinet & accès" },
  { id: "echanges", label: "Échanges" },
];

export function PortalCompteWorkspace({
  displayName,
  avatarUrl,
  avatarSource,
  roleLabel,
  profileStatusLabel,
  loginUsername,
  hasPassword,
  discordLinked,
  discordUsername,
  inviteReturnHref,
  profileDisplayName,
  profileTitle,
  profilePhone,
  profileBio,
  roleLabelAccess,
  accessNote,
  patronPending,
  siteRole,
  cabinetAttention,
  inviteBanner,
}: {
  displayName: string;
  avatarUrl: string | null;
  avatarSource: CompteAvatarSourceLabel | null;
  roleLabel: string;
  profileStatusLabel: string;
  loginUsername: string | null;
  hasPassword: boolean;
  discordLinked: boolean;
  discordUsername: string;
  inviteReturnHref?: string;
  profileDisplayName: string;
  profileTitle: string;
  profilePhone: string;
  profileBio: string;
  roleLabelAccess: string;
  accessNote: string | null;
  patronPending: boolean;
  siteRole: SiteRole;
  cabinetAttention: boolean;
  inviteBanner: ReactNode;
}) {
  const [tab, setTab] = useState<TabId>("profil");
  const [exchangeCount, setExchangeCount] = useState<number | null>(null);

  const onExchangeCount = useCallback((n: number) => setExchangeCount(n), []);

  useEffect(() => {
    if (tab === "echanges") return;
    void fetch("/api/portal/inbox/threads")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { threads?: unknown[] } | null) => {
        if (data?.threads) setExchangeCount(data.threads.length);
      })
      .catch(() => undefined);
  }, [tab]);

  const exchangeLabel =
    exchangeCount === null ? "Échanges" : `Échanges (${exchangeCount})`;

  return (
    <div className="portal-compte-workspace">
      {inviteBanner}
      <header className="portal-compte-head">
        <h1 className="portal-compte-head__title">Mon compte</h1>
        <nav className="portal-compte-tabs" aria-label="Sections du compte">
          {TABS.map((t) => {
            const isActive = tab === t.id;
            let label = t.label;
            if (t.id === "echanges") label = exchangeLabel;
            return (
              <button
                key={t.id}
                type="button"
                className={
                  isActive ? "portal-compte-tabs__btn portal-compte-tabs__btn--active" : "portal-compte-tabs__btn"
                }
                aria-current={isActive ? "page" : undefined}
                onClick={() => setTab(t.id)}
              >
                {label}
                {t.id === "cabinet" && cabinetAttention ? (
                  <span className="portal-compte-tabs__dot" title="Action ou suivi en cours" />
                ) : null}
              </button>
            );
          })}
        </nav>
      </header>

      {tab === "profil" ? (
        <div className="portal-compte-panel portal-compte-panel--profil pb-6">
          <div className="portal-compte-profil-grid">
            <ProfileAvatarEditor
              layout="cefTablet"
              displayName={displayName}
              previewUrl={avatarUrl}
              roleLabel={roleLabel}
              statusLabel={profileStatusLabel}
              avatarSource={avatarSource}
            />
            <PortalAccountSecurityPanel
              layout="cefTablet"
              loginUsername={loginUsername}
              hasPassword={hasPassword}
              discordLinked={discordLinked}
              discordUsername={discordUsername}
              inviteReturnHref={inviteReturnHref}
            />
          </div>
          <div className="portal-compte-profil-footer">
            <button
              type="button"
              className="portal-compte-mini-card"
              onClick={() => setTab("cabinet")}
            >
              <span className="portal-compte-mini-card__kicker">Identité cabinet</span>
              <span className="portal-compte-mini-card__value">{profileDisplayName || "À compléter"}</span>
              <span className="portal-compte-mini-card__hint text-[var(--scorp-muted)]">
                {profileTitle || profilePhone || "Ouvrir Cabinet & accès"}
              </span>
            </button>
            <button
              type="button"
              className="portal-compte-mini-card"
              onClick={() => setTab("echanges")}
            >
              <span className="portal-compte-mini-card__kicker">Accès / Échanges</span>
              <span className="portal-compte-mini-card__value">{roleLabelAccess}</span>
              <span className="portal-compte-mini-card__hint portal-compte-mini-card__link">Voir les échanges →</span>
            </button>
          </div>
        </div>
      ) : null}

      {tab === "cabinet" ? (
        <div className="portal-compte-panel portal-compte-panel--cabinet">
          <div className="portal-compte-cabinet-grid">
            <PortalCompteCabinetForm
              displayName={profileDisplayName}
              title={profileTitle}
              phoneRp={profilePhone}
              bio={profileBio}
            />
            <PortalCompteAccessCard
              roleLabel={roleLabelAccess}
              loginUsername={loginUsername}
              accessNote={accessNote}
              patronPending={patronPending}
              siteRole={siteRole}
            />
          </div>
        </div>
      ) : null}

      {tab === "echanges" ? (
        <div className="portal-compte-panel portal-compte-panel--echanges">
          <InboxThreadPanel
            layout="cefTablet"
            title="Mes échanges avec le cabinet"
            onThreadCount={onExchangeCount}
          />
        </div>
      ) : null}
    </div>
  );
}