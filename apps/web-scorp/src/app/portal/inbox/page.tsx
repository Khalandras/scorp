import Link from "next/link";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { inboxListWhere } from "@/lib/inbox/inbox-access";
import { requireUser } from "@/lib/session";
import { hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";
export default async function PortalInboxPage() {
  const { user } = await requireUser();
  const staff = hasMinRole(user.siteRole, SiteRole.ASSISTANT);

  const where = await inboxListWhere(user);
  const threads = await scorpDb.inboxThread.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 60,
    select: {
      id: true,
      title: true,
      status: true,
      source: true,
      updatedAt: true,
      publicSenderName: true,
    },
  });

  return (
    <PortalPageFrame title={staff ? "Boîte de réception" : "Mes échanges"} kicker={staff ? "Cabinet" : "Contact"}>
      {staff ? (
        <p className="mb-6 max-w-2xl text-sm text-[var(--scorp-muted)]">
          Messages du formulaire vitrine et échanges portail. Assignez et répondez depuis le détail du fil.
        </p>
      ) : null}
      <ul className="divide-y divide-white/10 rounded border border-white/10">
        {threads.length === 0 ? (
          <li className="p-6 text-sm text-[var(--scorp-muted)]">Aucun fil.</li>
        ) : (
          threads.map((t) => (
            <li key={t.id} className="p-4 hover:bg-white/[0.03]">
              <Link href={`/portal/inbox/${t.id}`} className="scorp-link block font-medium text-white">
                {t.title}
              </Link>
              <p className="mt-1 text-xs text-[var(--scorp-muted)]">
                {t.status}
                {t.source === "PUBLIC_FORM" ? " · vitrine" : " · portail"}
                {t.publicSenderName ? ` · ${t.publicSenderName}` : ""} ·{" "}
                {t.updatedAt.toLocaleString("fr-FR")}
              </p>
            </li>
          ))
        )}
      </ul>
    </PortalPageFrame>
  );
}