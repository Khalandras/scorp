import Link from "next/link";
import {
  approvePatronAttachmentRequestForm,
  rejectPatronAttachmentRequestForm,
} from "@/app/admin-actions";
import { AdminStatusBadge } from "@/components/admin/AdminStatusBadge";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { requestStatusLabel } from "@/lib/admin/admin-labels";
import { requireStaff } from "@/lib/session";
import { RequestStatus, scorpDb } from "@khalandras/db-scorp";

export default async function AdminPatronRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await requireStaff();
  const { tab } = await searchParams;
  const showHistory = tab === "history";

  const requests = await scorpDb.patronAttachmentRequest.findMany({
    where: showHistory
      ? { status: { not: RequestStatus.PENDING } }
      : { status: RequestStatus.PENDING },
    include: {
      requester: { include: { profile: true } },
      employerOrg: { select: { id: true, displayName: true, legalName: true } },
    },
    orderBy: { createdAt: showHistory ? "desc" : "asc" },
    take: showHistory ? 50 : undefined,
  });

  return (
    <PortalPageFrame title="Rattachements dirigeants" kicker="Administration">
      <div className="flex gap-2 text-sm">
        <Link
          href="/admin/patron-requests"
          className={!showHistory ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)] scorp-link"}
        >
          En attente
        </Link>
        <span className="text-[var(--scorp-muted)]">/</span>
        <Link
          href="/admin/patron-requests?tab=history"
          className={showHistory ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)] scorp-link"}
        >
          Traitées
        </Link>
      </div>
      <ul className="mt-8 space-y-4">
        {requests.length === 0 ? (
          <li className="text-sm text-[var(--scorp-muted)]">Aucune demande.</li>
        ) : (
          requests.map((req) => (
            <li key={req.id} className="portal-card portal-card--holo space-y-3 p-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="text-white">
                  {req.requester.profile?.displayName ?? req.requester.loginUsername ?? "Compte"} →{" "}
                  {req.employerOrg.legalName || req.employerOrg.displayName}
                </p>
                <AdminStatusBadge {...requestStatusLabel(req.status)} />
              </div>
              <p className="text-xs text-[var(--scorp-muted)]">
                {req.createdAt.toLocaleString("fr-FR")}
                {req.employerOrgId ? (
                  <>
                    {" · "}
                    <Link
                      href={`/portal/tools/contracts/org/${req.employerOrgId}`}
                      className="scorp-link"
                    >
                      Dossier structure
                    </Link>
                  </>
                ) : null}
              </p>
              {req.status === RequestStatus.PENDING ? (
                <div className="flex flex-wrap gap-4">
                  <form action={approvePatronAttachmentRequestForm} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="requestId" value={req.id} />
                    <input
                      name="resolutionNote"
                      placeholder="Note (optionnel)"
                      className="scorp-field text-sm"
                    />
                    <button type="submit" className="scorp-btn-primary text-sm">
                      Valider
                    </button>
                  </form>
                  <form action={rejectPatronAttachmentRequestForm} className="flex flex-1 flex-wrap items-end gap-2">
                    <input type="hidden" name="requestId" value={req.id} />
                    <input name="resolutionNote" placeholder="Motif du refus" className="scorp-field min-w-[12rem] flex-1 text-sm" />
                    <button type="submit" className="scorp-btn-secondary text-sm">
                      Refuser
                    </button>
                  </form>
                </div>
              ) : req.resolutionNote ? (
                <p className="text-[var(--scorp-muted)]">{req.resolutionNote}</p>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </PortalPageFrame>
  );
}