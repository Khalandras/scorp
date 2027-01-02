import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteRole } from "@khalandras/db-scorp";
import { ClientActTemplatePicker } from "@/components/portal/client-acts/ClientActTemplatePicker";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { facadeClientActs } from "@/content/facade";
import { listOwnClientActs } from "@/lib/legal-acts/client-act-service";
import { CLIENT_ACT_STATE_LABELS, CLIENT_SELF_TEMPLATES, clientActState } from "@/lib/legal-acts/client-act-state";
import { getLegalActTemplate } from "@/lib/legal-acts/legal-act-registry";
import { requireUser } from "@/lib/session";

export default async function ClientActsPage() {
  const { user } = await requireUser();
  if (user.siteRole !== SiteRole.CLIENT) notFound();

  const acts = await listOwnClientActs(user.id);
  const templates = CLIENT_SELF_TEMPLATES.map((id) => {
    const { title, summary } = getLegalActTemplate(id);
    return { id, title, summary };
  });

  return (
    <PortalPageFrame title={facadeClientActs.title} kicker={facadeClientActs.kicker} headingLayout="inline">
      <p className="text-sm text-[var(--scorp-muted)]">{facadeClientActs.lead}</p>
      <section className="mt-6">
        <h2 className="text-lg text-[var(--scorp-gold)]">Nouvel acte</h2>
        <ClientActTemplatePicker templates={templates} />
      </section>
      <section className="portal-card mt-6 p-4">
        <h2 className="text-lg text-[var(--scorp-gold)]">Actes en cours et validés</h2>
        {acts.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--scorp-muted)]">Aucun acte pour le moment.</p>
        ) : (
          <ul className="mt-2 divide-y divide-[var(--scorp-border)] text-sm">
            {acts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link href={`/portal/actes/${a.id}`} className="text-white hover:underline">
                  {getLegalActTemplate(a.templateKey).title}
                  {a.recipientLabel ? ` · ${a.recipientLabel}` : ""}
                </Link>
                <span className="text-xs text-[var(--scorp-gold)]">{CLIENT_ACT_STATE_LABELS[clientActState(a)]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PortalPageFrame>
  );
}
