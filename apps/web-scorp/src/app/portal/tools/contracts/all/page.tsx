import Link from "next/link";
import { notFound } from "next/navigation";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { requireContractsPortalUser } from "@/lib/contracts/session-guard";
import { isContractsStaff, listContractsScope, orgContractIdsForUser } from "@/lib/contracts/access";
import { AdminStatusBadge } from "@/components/admin/AdminStatusBadge";
import { ContractsRegenAllDeliverables } from "@/components/portal/contracts/ContractsRegenAllDeliverables";
import { employmentContractStatusLabel } from "@/lib/admin/admin-labels";
import { sectorLabelFr } from "@/lib/contracts/display-labels";
import { scorpDb } from "@khalandras/db-scorp";

export default async function ContractsAllCdiPage() {
  const { user } = await requireContractsPortalUser();
  const staff = isContractsStaff(user);
  if (!staff) notFound();

  const scope = listContractsScope(user);
  const where = scope.staffView
    ? {}
    : {
        OR: [
          { ownerUserId: scope.ownerUserId },
          { id: { in: await orgContractIdsForUser(user.id) } },
        ],
      };
  const contracts = await scorpDb.employmentContract.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 80,
  });

  return (
    <PortalPageFrame title="Tous les CDI récents" kicker="Contrats">
      <Link href="/portal/tools/contracts" className="text-xs text-[var(--scorp-muted)] underline">
        Retour aux entreprises
      </Link>
      <div className="mt-4">
        <ContractsRegenAllDeliverables />
      </div>
      <ul className="portal-card portal-card--holo mt-8 divide-y divide-[var(--portal-border)]">
        {contracts.length === 0 && (
          <li className="p-6 text-sm text-[var(--scorp-muted)]">Aucun contrat pour le moment.</li>
        )}
        {contracts.map((c) => {
          const statusBadge = employmentContractStatusLabel(c.status);
          return (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
              <div>
                <Link href={`/portal/tools/contracts/${c.id}`} className="scorp-link font-medium">
                  {c.employeeDisplayName || "Sans nom"}
                </Link>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--scorp-muted)]">
                  <AdminStatusBadge label={statusBadge.label} tone={statusBadge.tone} />
                  <span>
                    {c.grade} · {sectorLabelFr(c.sectorId)}
                    {c.weeklyAmount ? ` · ${c.weeklyAmount.toLocaleString("fr-FR")} $/sem.` : ""}
                  </span>
                </p>
              </div>
              <span className="text-xs text-[var(--scorp-muted)]">
                {c.updatedAt.toLocaleDateString("fr-FR")}
              </span>
            </li>
          );
        })}
      </ul>
    </PortalPageFrame>
  );
}