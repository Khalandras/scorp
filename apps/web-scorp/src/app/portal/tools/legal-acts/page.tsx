import { LegalActsHubClient } from "@/components/portal/legal-acts/LegalActsHubClient";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { facadePortalLegalActs } from "@/content/facade";
import {
  loadLegalActCatalog,
  listLegalActTemplates,
  type LegalActPhase,
} from "@/lib/legal-acts/legal-act-registry";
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
  for (const t of templates) {
    if (!templatesByPhase[t.phase]) templatesByPhase[t.phase] = [];
    templatesByPhase[t.phase]!.push({
      id: t.id,
      title: t.title,
      summary: t.summary,
      articleBadges: t.articleBadges,
      phase: t.phase,
    });
  }

  return (
    <PortalPageFrame
      title={facadePortalLegalActs.hubTitle}
      kicker={facadePortalLegalActs.hubKicker}
      headingLayout="inline"
    >
      <p className="text-sm text-[var(--scorp-muted)]">{facadePortalLegalActs.hubLead}</p>
      <Suspense fallback={<p className="mt-6 text-sm text-[var(--scorp-muted)]">Chargement du classeur…</p>}>
        <LegalActsHubClient phaseLabels={catalog.phaseLabels ?? {}} templatesByPhase={templatesByPhase} />
      </Suspense>
    </PortalPageFrame>
  );
}