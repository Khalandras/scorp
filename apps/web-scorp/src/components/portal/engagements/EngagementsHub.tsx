"use client";

import Link from "next/link";
import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { EngagementsKanban } from "@/components/portal/engagements/EngagementsKanban";
import { PortalListToolbar } from "@/components/portal/PortalListToolbar";
import { facadePortalEngagements } from "@/content/facade";

type OrgRow = {
  id: string;
  displayName: string;
  legalName: string;
  defaultSectorId: string | null;
};

type PackRow = {
  id: string;
  title: string;
  description?: string;
};

type TemplateRow = {
  id: string;
  title: string;
  category: string;
  pole: string;
};

type EngagementRow = {
  id: string;
  templateId: string;
  title: string;
  status: string;
  updatedAt: string;
  organizationId: string | null;
  orgDisplayName: string | null;
};

export function EngagementsHub({
  orgs,
  packs,
  suggestPackId,
  templates,
  engagements,
  initialOrgId,
  initialTemplate,
  initialMatterId,
  initialPackId,
}: {
  orgs: OrgRow[];
  packs: PackRow[];
  suggestPackId?: string | null;
  templates: TemplateRow[];
  engagements: EngagementRow[];
  initialOrgId?: string;
  initialTemplate?: string;
  initialMatterId?: string;
  initialPackId?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [creating, setCreating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "kanban">("list");

  const selectedOrgId = useMemo(() => {
    const fromUrl = searchParams.get("orgId")?.trim();
    return fromUrl || initialOrgId || "";
  }, [searchParams, initialOrgId]);

  const matterIdFromUrl = useMemo(() => {
    const fromUrl = searchParams.get("matterId")?.trim();
    return fromUrl || initialMatterId?.trim() || "";
  }, [searchParams, initialMatterId]);

  const selectedOrg = orgs.find((o) => o.id === selectedOrgId);

  function setOrg(orgId: string) {
    const q = new URLSearchParams(searchParams.toString());
    if (orgId) q.set("orgId", orgId);
    else q.delete("orgId");
    const s = q.toString();
    router.push(s ? `/portal/tools/engagements?${s}` : "/portal/tools/engagements");
  }

  const filteredEngagements = useMemo(() => {
    if (!selectedOrgId) return engagements;
    return engagements.filter((e) => e.organizationId === selectedOrgId);
  }, [engagements, selectedOrgId]);

  async function createDraft(templateId: string, packId?: string) {
    if (!selectedOrgId) {
      setError("Choisissez une entreprise avant de créer un document.");
      return;
    }
    const creatingKey = packId ?? templateId;
    setCreating(creatingKey);
    setError(null);
    try {
      const res = await fetch("/api/portal/engagements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(packId ? { packId } : { templateId }),
          organizationId: selectedOrgId,
          ...(matterIdFromUrl ? { matterId: matterIdFromUrl } : {}),
        }),
      });
      if (!res.ok) {
        setError("Création impossible. Vérifiez l'entreprise sélectionnée.");
        return;
      }
      const data = (await res.json()) as { engagement: { id: string } };
      router.push(`/portal/tools/engagements/${data.engagement.id}`);
    } finally {
      setCreating(null);
    }
  }

  const orgLocked = Boolean(selectedOrgId && selectedOrg);

  return (
    <div className="space-y-4">
      {!orgLocked ? (
        <p className="text-sm text-[var(--scorp-muted)]">
          Choisissez une entreprise ci-dessous, ou partez de{" "}
          <Link href="/portal/tools/contracts" className="scorp-link">
            Mandats clients
          </Link>{" "}
          puis onglet Mandats cabinet du dossier, ou « À classer ».
        </p>
      ) : null}
      {orgLocked ? (
        <div className="space-y-3">
          <p className="text-sm text-[var(--scorp-muted)]">
            <Link
              href={`/portal/tools/contracts/org/${encodeURIComponent(selectedOrgId)}?tab=mandats`}
              className="scorp-link"
            >
              ← Dossier {selectedOrg?.displayName}
            </Link>
          </p>
          <p className="rounded border border-[var(--scorp-border)] bg-black/20 px-4 py-3 text-sm text-[var(--scorp-muted)]">
            {facadePortalEngagements.orgLockedBanner}{" "}
            <Link
              href={`/portal/conventions/new?authorOrgId=${encodeURIComponent(selectedOrgId)}`}
              className="scorp-link text-[var(--scorp-gold)]"
            >
              {facadePortalEngagements.orgLockedB2bLink}
            </Link>
            {" · "}
            <Link href="/portal/conventions" className="scorp-link">
              {facadePortalEngagements.linkToB2bHub}
            </Link>
          </p>
        </div>
      ) : null}
      <section className="portal-card space-y-3 p-4">
        {!orgLocked ? (
          <>
            <h2 className="text-sm font-medium text-white">1. {facadePortalEngagements.clientOrgSectionTitle}</h2>
            <p className="text-xs text-[var(--scorp-muted)]">{facadePortalEngagements.clientOrgLead}</p>
          </>
        ) : (
          <h2 className="text-sm font-medium text-white">Entreprise · {selectedOrg?.displayName}</h2>
        )}
        {orgs.length === 0 ? (
          <p className="text-sm text-amber-200/90">
            Aucune fiche entreprise accessible.{" "}
            <Link href="/portal/tools/contracts?create=1" className="underline">
              Créer une fiche employeur
            </Link>
          </p>
        ) : orgLocked ? null : (
          <label className="flex max-w-md flex-col gap-1 text-sm">
            <span className="text-xs text-[var(--scorp-muted)]">Sélection</span>
            <select
              value={selectedOrgId}
              onChange={(e) => setOrg(e.target.value)}
              className="rounded border border-[var(--scorp-border)] bg-transparent px-3 py-2 text-white"
            >
              <option value="">Choisir une entreprise…</option>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.displayName} ({o.legalName})
                </option>
              ))}
            </select>
          </label>
        )}
        {!orgLocked ? (
          <Link href="/portal/tools/contracts" className="text-xs text-[var(--scorp-gold)] underline">
            Contrats · choisir une entreprise
          </Link>
        ) : null}
        {selectedOrg && !orgLocked ? (
          <p className="text-xs text-[var(--scorp-muted)]">
            Documents filtrés pour <span className="text-white">{selectedOrg.displayName}</span>.
          </p>
        ) : null}
      </section>

      {error ? <p className="text-xs text-red-400">{error}</p> : null}

      {initialTemplate && templates.some((t) => t.id === initialTemplate) && selectedOrgId ? (
        <p className="text-sm text-[var(--scorp-muted)]">
          Preset : <strong className="text-white">{initialTemplate}</strong>{" "}
          <button
            type="button"
            className="text-[var(--scorp-gold)] underline"
            disabled={creating !== null}
            onClick={() => void createDraft(initialTemplate)}
          >
            {creating === initialTemplate ? "Création…" : "Créer le brouillon"}
          </button>
        </p>
      ) : null}

      {packs.length > 0 ? (
        <section>
          <h2 className="mb-1 text-sm font-medium text-white">Démarrage rapide par pack</h2>
          <p className="mb-3 text-xs text-[var(--scorp-muted)]">
            Brouillon prérempli en un clic.{" "}
            {suggestPackId ? (
              <span className="text-[var(--scorp-gold)]">Pack suggéré selon le secteur de l&apos;entreprise.</span>
            ) : null}
          </p>
          {!selectedOrgId ? (
            <p
              role="status"
              className="mb-3 border-l-2 border-[var(--scorp-gold)] bg-[color-mix(in_srgb,var(--scorp-gold)_8%,transparent)] px-3 py-2 text-sm text-[var(--scorp-gold)]"
            >
              Choisissez d&apos;abord une entreprise ci-dessus pour activer les packs.
            </p>
          ) : null}
          <div className={`grid gap-3 transition-opacity sm:grid-cols-2 ${selectedOrgId ? "" : "opacity-60"}`}>
            {packs.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={creating !== null || !selectedOrgId}
                className={`portal-card rounded-lg border p-4 text-left transition enabled:hover:border-[var(--scorp-gold)] disabled:cursor-not-allowed ${
                  p.id === suggestPackId
                    ? "border-[var(--scorp-gold)] bg-[var(--scorp-gold)]/5"
                    : "border-[var(--scorp-border)]"
                }`}
                onClick={() => void createDraft("", p.id)}
              >
                <div className="text-sm font-medium text-white">{p.title}</div>
                {p.description ? (
                  <p className="mt-1 text-xs text-[var(--scorp-muted)]">{p.description}</p>
                ) : null}
                {creating === p.id ? (
                  <span className="mt-2 block text-xs text-[var(--scorp-gold)]">Création…</span>
                ) : null}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <h2 className="mb-1 text-sm font-medium text-white">2. {facadePortalEngagements.newDocumentTitle}</h2>
        <p className="mb-3 text-xs text-[var(--scorp-muted)]">{facadePortalEngagements.newDocumentLead}</p>
        {!selectedOrgId ? (
          <p className="text-sm text-[var(--scorp-muted)]">Sélectionnez une entreprise pour continuer.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((t) => (
              <button
                key={t.id}
                type="button"
                disabled={creating !== null || !selectedOrgId}
                className="portal-card rounded-lg border border-[var(--scorp-border)] p-4 text-left transition hover:border-[var(--scorp-gold)] disabled:cursor-not-allowed"
                onClick={() => void createDraft(t.id)}
              >
                <div className="text-sm font-medium text-white">{t.title}</div>
                <div className="mt-1 text-xs text-[var(--scorp-muted)]">
                  {facadePortalEngagements.templateCardSubtitle(t.pole)}
                </div>
                {creating === t.id ? (
                  <span className="mt-2 block text-xs text-[var(--scorp-gold)]">Création…</span>
                ) : null}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <PortalListToolbar
          title="Mandats"
          viewToggle={
            <>
              <button
                type="button"
                className={`text-xs px-2 py-1 ${view === "list" ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)]"}`}
                onClick={() => setView("list")}
              >
                Liste
              </button>
              <button
                type="button"
                className={`text-xs px-2 py-1 ${view === "kanban" ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)]"}`}
                onClick={() => setView("kanban")}
              >
                Kanban
              </button>
            </>
          }
        />
        {filteredEngagements.length === 0 ? (
          <p className="text-sm text-[var(--scorp-muted)]">
            {selectedOrgId ? "Aucun brouillon pour cette entreprise." : "Aucun brouillon pour l'instant."}
          </p>
        ) : view === "kanban" ? (
          <EngagementsKanban engagements={filteredEngagements} />
        ) : (
          <ul className="divide-y divide-[var(--scorp-border)] rounded-lg border border-[var(--scorp-border)]">
            {filteredEngagements.map((e) => (
              <li key={e.id}>
                <PortalTransitionLink
                  href={`/portal/tools/engagements/${e.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm hover:bg-white/5"
                >
                  <span className="text-white">
                    {e.title}
                    {!e.organizationId ? (
                      <span className="ml-2 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] uppercase text-amber-200">
                        Sans entreprise
                      </span>
                    ) : null}
                  </span>
                  <span className="text-xs text-[var(--scorp-muted)]">
                    {e.orgDisplayName ? `${e.orgDisplayName} · ` : ""}
                    {e.status} · {new Date(e.updatedAt).toLocaleDateString("fr-FR")}
                  </span>
                </PortalTransitionLink>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}