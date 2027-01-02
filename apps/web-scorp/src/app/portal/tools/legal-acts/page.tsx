import { LegalActsHubClient } from "@/components/portal/legal-acts/LegalActsHubClient";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { facadePortalLegalActs } from "@/content/facade";
import {
  loadLegalActCatalog,
  listLegalActTemplates,
  type LegalActPhase,
} from "@/lib/legal-acts/legal-act-registry";
import { FREE_SENDER_TEMPLATES, hasFreeSender } from "@/lib/legal-acts/legal-act-sender";
import { requireUser, hasMinRole } from "@/lib/session";
import { SiteRole } from "@khalandras/db-scorp";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export default async function LegalActsHubPage() {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT) && !user.khandralasModerator && !user.isCeo) {
    notFound();
  }

  const catalog = loadLegalActCatalog();
  const templates = listLegalActTemplates();
  const templatesByPhase: Record<
    LegalActPhase,
    { id: string; title: string; summary: string; articleBadges: string[]; phase: LegalActPhase }[]
  > = {} as Record<
    LegalActPhase,
    { id: string; title: string; summary: string; articleBadges: string[]; phase: LegalActPhase }[]
  >;
  const toCard = (t: (typeof templates)[number]) => ({
    id: t.id,
    title: t.title,
    summary: t.summary,
    articleBadges: t.articleBadges,
    phase: t.phase,
  });
  const featured = FREE_SENDER_TEMPLATES.flatMap((id) => templates.filter((t) => t.id === id).map(toCard));
  for (const t of templates) {
    if (hasFreeSender(t.id)) continue;
    if (!templatesByPhase[t.phase]) templatesByPhase[t.phase] = [];
    templatesByPhase[t.phase]!.push(toCard(t));
  }

  return (
    <PortalPageFrame
      title={facadePortalLegalActs.hubTitle}
      kicker={facadePortalLegalActs.hubKicker}
      headingLayout="inline"
    >
      <p className="text-sm text-[var(--scorp-muted)]">{facadePortalLegalActs.hubLead}</p>
      <Suspense fallback={<p className="mt-6 text-sm text-[var(--scorp-muted)]">Chargement du classeur…</p>}>
        <LegalActsHubClient
          featured={featured}
          phaseLabels={catalog.phaseLabels ?? {}} templatesByPhase={templatesByPhase} />
      </Suspense>
    </PortalPageFrame>
  );
}