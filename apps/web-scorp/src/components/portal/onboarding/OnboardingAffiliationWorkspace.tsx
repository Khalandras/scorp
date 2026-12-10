"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { submitAccessRequest } from "@/app/actions";
import { CreateEmployerOrgForm } from "@/components/portal/onboarding/CreateEmployerOrgForm";
import { facadeOnboarding } from "@/content/facade";

type ClaimRow = {
  id: string;
  kind: string;
  status: string;
  resolutionNote: string | null;
  createdAt: string;
  requestedOrgRole?: string | null;
};

export function OnboardingAffiliationWorkspace({
  defaultDisplayName,
  sectors,
}: {
  defaultDisplayName: string;
  sectors: { id: string; labelFr: string }[];
}) {
  const [mode, setMode] = useState<"choose" | "client" | "employer" | "create-org" | "contact">("choose");
  const [claims, setClaims] = useState<ClaimRow[]>([]);
  const [matterNumber, setMatterNumber] = useState("");
  const [civilName, setCivilName] = useState(defaultDisplayName);
  const [clientMatch, setClientMatch] = useState<{ clientRecordId: string; labelMasked: string } | null>(
    null,
  );
  const [orgQuery, setOrgQuery] = useState("");
  const [orgItems, setOrgItems] = useState<
    { id: string; legalNameMasked: string; hasOwner?: boolean }[]
  >([]);
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [selectedOrgHasOwner, setSelectedOrgHasOwner] = useState(false);
  const [requestedOrgRole, setRequestedOrgRole] = useState<"CEO" | "CO_OWNER" | "MANAGER">("CEO");
  const [roleLabel, setRoleLabel] = useState("");
  const [identityNote, setIdentityNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadClaims = useCallback(async () => {
    const res = await fetch("/api/portal/account-claims");
    if (!res.ok) return;
    const data = (await res.json()) as { claims: ClaimRow[] };
    setClaims(data.claims ?? []);
  }, []);

  useEffect(() => {
    void loadClaims();
  }, [loadClaims]);

  async function searchClient() {
    setError(null);
    setClientMatch(null);
    const res = await fetch("/api/portal/account-claims/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "CLIENT_RECORD",
        matterNumber: matterNumber.trim(),
        civilName: civilName.trim(),
      }),
    });
    const data = (await res.json()) as { match?: { clientRecordId: string; labelMasked: string } };
    if (!data.match) {
      setError("Aucune correspondance. Vérifiez le numéro de dossier et l'identité civile.");
      return;
    }
    setClientMatch(data.match);
  }

  async function submitClientClaim() {
    if (!clientMatch) return;
    const res = await fetch("/api/portal/account-claims", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "CLIENT_RECORD",
        clientRecordId: clientMatch.clientRecordId,
      }),
    });
    const data = (await res.json()) as { autoApproved?: boolean; nextPath?: string; error?: string };
    if (!res.ok) {
      setError(data.error ?? "Demande impossible.");
      return;
    }
    setMessage(
      data.autoApproved
        ? "Dossier rattaché. Vous pouvez accéder à vos affaires."
        : "Demande transmise au cabinet pour validation.",
    );
    void loadClaims();
  }

  async function searchOrgs() {
    const res = await fetch("/api/portal/account-claims/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "EMPLOYER_ORG", query: orgQuery }),
    });
    const data = (await res.json()) as {
      items: { id: string; legalNameMasked: string; hasOwner?: boolean }[];
    };
    setOrgItems(data.items ?? []);
  }

  function pickOrg(id: string) {
    setSelectedOrgId(id);
    const row = orgItems.find((o) => o.id === id);
    const hasOwner = Boolean(row?.hasOwner);
    setSelectedOrgHasOwner(hasOwner);
    setRequestedOrgRole(hasOwner ? "CO_OWNER" : "CEO");
  }

  async function submitEmployerClaim() {
    if (!selectedOrgId || identityNote.trim().length < 20) {
      setError("Sélectionnez une structure et décrivez votre fonction (20 caractères minimum).");
      return;
    }
    const res = await fetch("/api/portal/account-claims", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "EMPLOYER_ORG",
        employerOrgId: selectedOrgId,
        requestedOrgRole,
        claimedRoleLabel: roleLabel,
        identityNote,
      }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (data.error === "ceo_slot_taken") {
        setError("Cette structure a déjà un patron titulaire. Demandez un rattachement en co-patron ou responsable.");
      } else {
        setError(data.error ?? "Demande impossible.");
      }
      return;
    }
    setMessage(
      requestedOrgRole === "CEO"
        ? "Demande de rattachement patron transmise au cabinet."
        : "Demande de copatronat transmise. Le titulaire ou le cabinet validera votre accès.",
    );
    void loadClaims();
  }

  function claimStatusLabel(c: ClaimRow): string | null {
    if (c.kind !== "EMPLOYER_ORG" || c.status !== "PENDING") return null;
    const role = c.requestedOrgRole ?? "CEO";
    if (role === "CO_OWNER" || role === "MANAGER") {
      return "Votre demande de copatronat est en attente de validation par le titulaire de l'entreprise ou le cabinet S·CORP.";
    }
    return "Votre demande de rattachement patron est en attente de validation par le cabinet S·CORP.";
  }

  if (mode === "choose") {
    return (
      <div className="space-y-6">
        {claims.length > 0 ? (
          <ul className="space-y-2 text-sm text-[var(--scorp-muted)]">
            {claims.map((c) => {
              const pendingHint = claimStatusLabel(c);
              return (
                <li key={c.id}>
                  {c.kind} · {c.status}
                  {c.resolutionNote ? ` · ${c.resolutionNote}` : ""}
                  {pendingHint ? <p className="mt-1 text-xs text-amber-200/90">{pendingHint}</p> : null}
                </li>
              );
            })}
          </ul>
        ) : null}
        <div className="grid gap-3 md:grid-cols-2">
          <button
            type="button"
            className="portal-card scorp-card-lift block p-6 text-left"
            onClick={() => setMode("create-org")}
          >
            <p className="font-medium text-white">{facadeOnboarding.createOrgCardTitle}</p>
            <p className="mt-2 text-xs text-[var(--scorp-muted)]">{facadeOnboarding.createOrgCardHint}</p>
          </button>
          <button
            type="button"
            className="portal-card scorp-card-lift block p-6 text-left"
            onClick={() => setMode("client")}
          >
            <p className="font-medium text-white">Rattacher un dossier client</p>
            <p className="mt-2 text-xs text-[var(--scorp-muted)]">Par numéro d&apos;affaire et identité civile.</p>
          </button>
          <button
            type="button"
            className="portal-card scorp-card-lift block p-6 text-left"
            onClick={() => setMode("employer")}
          >
            <p className="font-medium text-white">Rattacher une structure</p>
            <p className="mt-2 text-xs text-[var(--scorp-muted)]">Société enregistrée chez S·CORP.</p>
          </button>
          <button
            type="button"
            className="portal-card scorp-card-lift block p-6 text-left"
            onClick={() => setMode("contact")}
          >
            <p className="font-medium text-white">Première prise de contact</p>
            <p className="mt-2 text-xs text-[var(--scorp-muted)]">Demande d&apos;accréditation et message au cabinet.</p>
          </button>
        </div>
        <Link href="/portal" className="scorp-link text-sm">
          Retour au portail
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button type="button" className="text-xs text-[var(--scorp-muted)] underline" onClick={() => setMode("choose")}>
        ← Retour
      </button>
      {message ? <p className="text-sm text-[var(--scorp-gold)]">{message}</p> : null}
      {error ? <p className="text-sm text-red-300">{error}</p> : null}

      {mode === "client" ? (
        <div className="space-y-3">
          <input
            className="scorp-field w-full"
            placeholder="Numéro de dossier (MAT-…)"
            value={matterNumber}
            onChange={(e) => setMatterNumber(e.target.value)}
          />
          <input
            className="scorp-field w-full"
            placeholder="Nom & prénom"
            value={civilName}
            onChange={(e) => setCivilName(e.target.value)}
          />
          <button type="button" className="scorp-btn-secondary" onClick={() => void searchClient()}>
            Rechercher
          </button>
          {clientMatch ? (
            <div className="rounded border border-[var(--scorp-border)] p-4">
              <p className="text-sm text-white">Correspondance : {clientMatch.labelMasked}</p>
              <button type="button" className="scorp-btn-primary mt-3" onClick={() => void submitClientClaim()}>
                Confirmer le rattachement
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {mode === "create-org" ? (
        <CreateEmployerOrgForm sectors={sectors} defaultRepresentativeName={defaultDisplayName} />
      ) : null}

      {mode === "employer" ? (
        <div className="space-y-3">
          <input
            className="scorp-field w-full"
            placeholder="Recherche structure"
            value={orgQuery}
            onChange={(e) => setOrgQuery(e.target.value)}
          />
          <button type="button" className="scorp-btn-secondary" onClick={() => void searchOrgs()}>
            Rechercher
          </button>
          <ul className="space-y-1 text-sm">
            {orgItems.map((o) => (
              <li key={o.id}>
                <button
                  type="button"
                  className={`w-full rounded px-2 py-1 text-left ${selectedOrgId === o.id ? "bg-white/10 text-white" : "text-[var(--scorp-muted)]"}`}
                  onClick={() => pickOrg(o.id)}
                >
                  {o.legalNameMasked}
                </button>
              </li>
            ))}
          </ul>
          <fieldset className="space-y-2 text-sm">
            <legend className="text-[var(--scorp-muted)]">Rôle demandé</legend>
            <label className="flex items-center gap-2 text-[var(--scorp-muted)]">
              <input
                type="radio"
                name="requestedOrgRole"
                checked={requestedOrgRole === "CEO"}
                disabled={selectedOrgHasOwner}
                onChange={() => setRequestedOrgRole("CEO")}
              />
              Patron titulaire
              {selectedOrgHasOwner ? (
                <span className="text-xs">(titulaire principal déjà en poste — demande de copatronat)</span>
              ) : null}
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="requestedOrgRole"
                checked={requestedOrgRole === "CO_OWNER"}
                onChange={() => setRequestedOrgRole("CO_OWNER")}
              />
              Co-patron / co-gérant
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="requestedOrgRole"
                checked={requestedOrgRole === "MANAGER"}
                onChange={() => setRequestedOrgRole("MANAGER")}
              />
              Responsable (RH / opérations)
            </label>
          </fieldset>
          <input
            className="scorp-field w-full"
            placeholder="Fonction affichée (PDG, Gérant…)"
            value={roleLabel}
            onChange={(e) => setRoleLabel(e.target.value)}
          />
          <textarea
            className="scorp-field w-full"
            rows={4}
            placeholder="Note justificative"
            value={identityNote}
            onChange={(e) => setIdentityNote(e.target.value)}
          />
          <button type="button" className="scorp-btn-primary" onClick={() => void submitEmployerClaim()}>
            Transmettre la demande
          </button>
        </div>
      ) : null}

      {mode === "contact" ? (
        <form action={submitAccessRequest} className="flex flex-col gap-4">
          <input type="hidden" name="roleRequested" value="CLIENT" />
          <label className="text-sm">
            Nom affiché
            <input name="displayName" className="scorp-field mt-2 w-full" defaultValue={defaultDisplayName} required />
          </label>
          <label className="text-sm">
            Motif
            <textarea name="motive" className="scorp-field mt-2 w-full" rows={4} required />
          </label>
          <button type="submit" className="scorp-btn-primary w-fit">
            Envoyer au cabinet
          </button>
        </form>
      ) : null}
    </div>
  );
}