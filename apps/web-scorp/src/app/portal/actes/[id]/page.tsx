import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";
import { ClientActForm } from "@/components/portal/client-acts/ClientActForm";
import { ClientActSeen } from "@/components/portal/client-acts/ClientActSeen";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { facadeClientActs } from "@/content/facade";
import { buildFontFaceCss } from "@/lib/contracts/contract-signature-html";
import { loadSignatureFontCatalog } from "@/lib/contracts/signature-fonts";
import { findOwnClientAct } from "@/lib/legal-acts/client-act-service";
import { getClientSelfKeys, pickClientSelfParams } from "@/lib/legal-acts/client-act-self";
import { CLIENT_ACT_STATE_LABELS, clientActState } from "@/lib/legal-acts/client-act-state";
import { getClientContributeEditors, getClientContributeGuidance } from "@/lib/legal-acts/legal-act-client-scope";
import { buildLegalBasisBlock } from "@/lib/legal-acts/legal-act-legal-basis";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";
import { getLegalActTemplate, loadLegalActCatalog } from "@/lib/legal-acts/legal-act-registry";
import { loadLegalActRenderBlocks } from "@/lib/legal-acts/legal-act-render";
import { parseJpegStorageKeys } from "@/lib/legal-acts/legal-act-storage";
import { requireUser } from "@/lib/session";

/** Le tampon du cabinet n'apparaît qu'après validation. */
const NO_STAMP = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

export default async function ClientActPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireUser();
  if (user.siteRole !== SiteRole.CLIENT) notFound();
  const { id } = await params;
  const act = await findOwnClientAct(user.id, id);
  if (!act) notFound();

  const key = act.templateKey;
  const template = getLegalActTemplate(key);
  const state = clientActState(act);
  const raw = mergeLegalActParams(key, act.paramsJson as Record<string, unknown>);

  let content;
  if (state === "draft") {
    const fonts = loadSignatureFontCatalog();
    const catalog = loadLegalActCatalog();
    const keys = getClientSelfKeys(key);
    const memberships = await scorpDb.organizationMember.findMany({
      where: { userId: user.id, status: "ACTIVE" },
      select: { organization: { select: { displayName: true } } },
    });
    content = (
      <ClientActForm
        actId={act.id}
        template={{ id: template.id, documentTitle: template.documentTitle }}
        guidance={getClientContributeGuidance(key)}
        editors={getClientContributeEditors(key)}
        editableKeys={keys}
        fieldDefs={Object.fromEntries(
          keys.flatMap((k) => (catalog.fieldDefs[k] ? [[k, catalog.fieldDefs[k]] as const] : [])),
        )}
        initialParams={pickClientSelfParams(key, raw)}
        organizationNames={memberships.map((m) => m.organization.displayName)}
        signatureFonts={fonts}
        renderBlocks={{ ...loadLegalActRenderBlocks(key), tamponUrl: NO_STAMP }}
        legalBasisHtml={buildLegalBasisBlock(key, raw)}
        fontFaceCss={buildFontFaceCss({ signatureFamilies: fonts.map((f) => f.family) })}
        returnNote={String(raw.clientReturnNote ?? "")}
      />
    );
  } else if (state === "submitted") {
    content = (
      <div className="portal-card p-4 text-sm">
        <p className="text-white">Votre acte est entre les mains du cabinet.</p>
        <p className="mt-1 text-[var(--scorp-muted)]">
          Un avocat le relit. Il sera publié ici une fois validé, ou vous sera renvoyé avec ses remarques.
        </p>
      </div>
    );
  } else {
    const pages = parseJpegStorageKeys(act.jpegStorageKeys);
    content = (
      <div className="space-y-4">
        {pages.map((_, i) => {
          const src = `/api/portal/client-acts/${act.id}/pages/${i + 1}/jpeg`;
          return (
            <a key={src} href={src} target="_blank" rel="noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`${template.title}, page ${i + 1}`} className="w-full max-w-3xl rounded" />
            </a>
          );
        })}
      </div>
    );
  }

  return (
    <PortalPageFrame title={template.title} kicker={facadeClientActs.kicker} subtitle={CLIENT_ACT_STATE_LABELS[state]}>
      <ClientActSeen actId={act.id} />
      <Link href="/portal/actes" className="scorp-link text-xs">
        Retour à mes actes
      </Link>
      <div className="mt-4">{content}</div>
    </PortalPageFrame>
  );
}
