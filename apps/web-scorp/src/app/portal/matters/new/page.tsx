import Link from "next/link";
import { createMatterCommisOffice, createMatterWithClient } from "@/app/actions";
import { ClientNameField } from "@/components/portal/matters/ClientNameField";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { matterOriginLabel } from "@/lib/matter-labels";
import { listMatterStaffOptions } from "@/lib/matter-staff";
import { requireMinRole, requireUser } from "@/lib/session";
import { MatterOrigin, SiteRole, scorpDb } from "@khalandras/db-scorp";
import { toDatetimeLocalValue } from "@/lib/datetime-local";

export default async function NewMatterPage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    type?: string;
    clientRecordId?: string;
    organizationId?: string;
    title?: string;
  }>;
}) {
  await requireMinRole(SiteRole.ASSISTANT);
  const { user } = await requireUser();
  const sp = await searchParams;
  const { mode } = sp;
  const presetType =
    sp.type === "CONSEIL" || sp.type === "AFFAIRES" || sp.type === "PENAL" ? sp.type : "PENAL";
  const presetClientRecordId = sp.clientRecordId?.trim() ?? "";
  const presetOrgId = sp.organizationId?.trim() ?? "";
  const presetTitle = sp.title?.trim() ?? "";
  const linkedRecord = presetClientRecordId
    ? await scorpDb.clientRecord.findUnique({
        where: { id: presetClientRecordId },
        select: { displayName: true },
      })
    : null;
  const isCommis = mode !== "standard";
  const staffOptions = await listMatterStaffOptions();
  const employerOrgs = await scorpDb.employerOrganization.findMany({
    where: { status: "ACTIVE" },
    orderBy: { displayName: "asc" },
    select: { id: true, displayName: true },
  });

  if (isCommis) {
    return (
      <PortalPageFrame title="Intervention immédiate" kicker="Commis d'office">
        <p className="mt-2 text-sm text-[var(--scorp-muted)]">
          Ouverture = prise d&apos;appel : date de l&apos;intervention, personne assistée, avocat. Une
          première présence est créée pour le bordereau ; le détail du dossier se complète ensuite.
        </p>
        <form action={createMatterCommisOffice} className="portal-card mt-6 space-y-4 p-6">
          <label className="block text-sm">
            <span className="text-xs text-[var(--scorp-muted)]">Date et heure de l&apos;appel</span>
            <input
              name="interventionAt"
              type="datetime-local"
              required
              defaultValue={toDatetimeLocalValue(new Date())}
              className="mt-1 w-full"
            />
          </label>
          <div className="block text-sm">
            <span className="text-xs text-[var(--scorp-muted)]">Personne assistée</span>
            <div className="mt-1">
              <ClientNameField required placeholder="Nom ou « Identité à confirmer »" />
            </div>
          </div>
          <label className="block text-sm">
            <span className="text-xs text-[var(--scorp-muted)]">Avocat en charge</span>
            <select name="leadUserId" defaultValue={user.id} className="mt-1 w-full">
              {staffOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <details className="text-sm">
            <summary className="cursor-pointer text-[var(--scorp-gold)]">Détails (optionnel)</summary>
            <div className="mt-3 space-y-3">
              <input name="title" placeholder="Intitulé (auto si vide)" className="w-full" />
              <select name="type" defaultValue="PENAL" className="w-auto">
                <option value="PENAL">Pénal</option>
                <option value="AFFAIRES">Affaires</option>
              </select>
              <input name="procedureHint" placeholder="GAV, audition…" className="w-full" />
              <input name="place" placeholder="Lieu / unité" className="w-full" />
              <input name="note" placeholder="Note une ligne" className="w-full" />
            </div>
          </details>

          <button type="submit" className="scorp-btn-primary px-4 py-2 text-sm">
            Ouvrir le dossier
          </button>
        </form>
        <Link href="/portal/matters/new?mode=standard" className="mt-4 inline-block text-sm scorp-link">
          Création classique
        </Link>
      </PortalPageFrame>
    );
  }

  return (
    <PortalPageFrame title="Nouveau dossier" kicker="Ouverture">
      <form action={createMatterWithClient} className="portal-card mt-6 space-y-4 p-6">
        {presetClientRecordId ? (
          <>
            <input type="hidden" name="clientRecordId" value={presetClientRecordId} />
            <p className="text-sm text-white">
              Personne assistée : <strong>{linkedRecord?.displayName ?? "Dossier lié"}</strong>
            </p>
          </>
        ) : (
          <div className="text-sm">
            <span className="text-xs text-[var(--scorp-muted)]">Personne assistée</span>
            <ClientNameField required />
          </div>
        )}
        <label className="block text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">Intitulé du dossier</span>
          <input name="title" placeholder="Affaire…" className="mt-1 w-full" defaultValue={presetTitle} />
        </label>
        <label className="block text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">Type</span>
          <select name="type" defaultValue={presetType} className="mt-1 w-auto">
            <option value="PENAL">Pénal</option>
            <option value="AFFAIRES">Affaires</option>
            <option value="CONSEIL">Conseil</option>
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">Origine</span>
          <select name="origin" defaultValue={MatterOrigin.RETAINER} className="mt-1 w-full">
            {(Object.keys(matterOriginLabel) as MatterOrigin[]).map((k) => (
              <option key={k} value={k}>
                {matterOriginLabel[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">Avocat en charge</span>
          <select name="leadUserId" defaultValue={user.id} className="mt-1 w-full">
            {staffOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">Organisation cliente (optionnel)</span>
          <select name="organizationId" className="mt-1 w-full" defaultValue={presetOrgId}>
            <option value="">Aucune (dossier perso)</option>
            {employerOrgs.map((org) => (
              <option key={org.id} value={org.id}>
                {org.displayName}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">Date d&apos;ouverture (optionnel, dossier passé)</span>
          <input name="openedAt" type="datetime-local" className="mt-1 w-full" />
        </label>
        <label className="block text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">Visibilité (si organisation)</span>
          <select name="visibility" defaultValue="PERSONAL" className="mt-1 w-full">
            <option value="PERSONAL">Personnel</option>
            <option value="ORG_RESTRICTED">Entreprise (restreint)</option>
            <option value="ORG_BROAD">Entreprise (large)</option>
            <option value="STAFF_ONLY">Cabinet seul</option>
          </select>
        </label>
        <button type="submit" className="scorp-btn-primary px-4 py-2 text-sm">
          Créer le dossier
        </button>
      </form>
      <Link href="/portal/matters/new?mode=commis" className="mt-4 inline-block text-sm scorp-link">
        Intervention commis d'office
      </Link>
    </PortalPageFrame>
  );
}
