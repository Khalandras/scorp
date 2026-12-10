import Link from "next/link";
import { approveAccessRequestForm, rejectAccessRequestForm } from "@/app/admin-actions";
import { AdminStatusBadge } from "@/components/admin/AdminStatusBadge";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { requestStatusLabel } from "@/lib/admin/admin-labels";
import { rolesForStaff, SITE_ROLE_LABELS } from "@/lib/admin-roles";
import { requireStaff } from "@/lib/session";
import { RequestStatus, SiteRole, scorpDb } from "@khalandras/db-scorp";

export default async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { user: actor } = await requireStaff();
  const { tab } = await searchParams;
  const showHistory = tab === "history";

  const requests = await scorpDb.accessRequest.findMany({
    where: showHistory
      ? { status: { not: RequestStatus.PENDING } }
      : { status: RequestStatus.PENDING },
    include: {
      user: { include: { profile: true } },
    },
    orderBy: { createdAt: showHistory ? "desc" : "asc" },
    take: showHistory ? 50 : undefined,
  });

  const assignable = rolesForStaff(actor.isCeo);

  return (
    <PortalPageFrame title="Demandes d'accès" kicker="Administration">
      <div className="flex gap-2 text-sm">
        <Link
          href="/admin/requests"
          className={!showHistory ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)] scorp-link"}
        >
          En attente
        </Link>
        <span className="text-[var(--scorp-muted)]">/</span>
        <Link
          href="/admin/requests?tab=history"
          className={showHistory ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)] scorp-link"}
        >
          Traitées
        </Link>
      </div>
      <ul className="mt-8 space-y-4">
        {requests.map((req) => (
          <li key={req.id} className="portal-card portal-card--holo p-5 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-lg text-white">{req.user.profile?.displayName ?? "Sans nom"}</p>
                <p className="text-xs text-[var(--scorp-muted)]">
                  Discord (interne) : {req.user.discordUsername} ·{" "}
                  <Link href={`/admin/users?q=${encodeURIComponent(req.user.discordUsername)}`} className="scorp-link">
                    Fiche compte
                  </Link>
                </p>
                <p className="mt-2 text-[var(--scorp-muted)]">{req.motive}</p>
                <p className="mt-1 text-xs">
                  Rôle demandé : {SITE_ROLE_LABELS[req.roleRequested] ?? req.roleRequested} ·{" "}
                  {req.createdAt.toLocaleString("fr-FR")}
                </p>
                {req.status !== RequestStatus.PENDING && req.resolutionNote ? (
                  <p className="mt-2 text-xs text-[var(--scorp-gold-dim)]">Note : {req.resolutionNote}</p>
                ) : null}
              </div>
              {(() => {
                const st = requestStatusLabel(req.status);
                return <AdminStatusBadge label={st.label} tone={st.tone} />;
              })()}
            </div>
            {req.status === RequestStatus.PENDING ? (
              <div className="mt-4 flex flex-col gap-3 border-t border-[var(--portal-border)] pt-4 lg:flex-row lg:items-end">
                <form action={approveAccessRequestForm} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="requestId" value={req.id} />
                  <label className="block text-xs">
                    Rôle accordé
                    <select
                      name="roleGranted"
                      defaultValue={
                        assignable.includes(req.roleRequested) ? req.roleRequested : SiteRole.CLIENT
                      }
                      className="scorp-field mt-1"
                    >
                      {assignable.map((r) => (
                        <option key={r} value={r}>
                          {SITE_ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button type="submit" className="scorp-btn-primary px-4 py-2 text-sm">
                    Approuver
                  </button>
                </form>
                <form action={rejectAccessRequestForm} className="flex flex-1 flex-wrap items-end gap-2">
                  <input type="hidden" name="requestId" value={req.id} />
                  <label className="block min-w-[12rem] flex-1 text-xs">
                    Motif du refus
                    <input name="resolutionNote" className="scorp-field mt-1 w-full" placeholder="Optionnel" />
                  </label>
                  <button
                    type="submit"
                    className="rounded border border-red-800 px-4 py-2 text-sm text-red-300 hover:bg-red-950/40"
                  >
                    Refuser
                  </button>
                </form>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {requests.length === 0 ? (
        <p className="mt-8 text-sm text-[var(--scorp-muted)]">
          {showHistory ? "Aucune demande traitée récemment." : "Aucune demande en attente."}
        </p>
      ) : null}
    </PortalPageFrame>
  );
}
