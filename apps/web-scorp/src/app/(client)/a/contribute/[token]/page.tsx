import { notFound } from "next/navigation";
import { LegalActClientContributeForm } from "@/components/portal/legal-acts/LegalActClientContributeForm";
import { isClientContributeInviteActive } from "@/lib/legal-acts/legal-act-client-invite";
import {
  getClientContributeEditors,
  getClientContributeGuidance,
  getClientEditableKeys,
  getClientReadonlyKeys,
  isClientContributeEnabled,
  pickClientVisibleParams,
} from "@/lib/legal-acts/legal-act-client-scope";
import { loadLegalActCatalog, getLegalActTemplate } from "@/lib/legal-acts/legal-act-registry";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";
import { loadSignatureFontCatalog } from "@/lib/contracts/signature-fonts";
import { scorpDb } from "@khalandras/db-scorp";

type Props = { params: Promise<{ token: string }> };

export const metadata = {
  robots: { index: false, follow: false },
  title: "Compléter votre acte · S·CORP",
};

export default async function LegalActClientContributePage({ params }: Props) {
  const { token } = await params;
  if (!token || token.length < 16) notFound();

  const act = await scorpDb.procedureAct.findFirst({
    where: { clientInviteToken: token },
  });
  if (!act || !isClientContributeInviteActive(act) || !isClientContributeEnabled(act.templateKey)) {
    notFound();
  }

  const template = getLegalActTemplate(act.templateKey);
  const catalog = loadLegalActCatalog();
  const merged = mergeLegalActParams(act.templateKey, act.paramsJson as Record<string, unknown>);
  const visible = pickClientVisibleParams(act.templateKey, merged as Record<string, unknown>);
  const readonlyKeys = getClientReadonlyKeys(act.templateKey);
  const readonlyFields = readonlyKeys.map((key) => ({
    key,
    label: catalog.fieldDefs[key]?.label ?? key,
    value: String(visible[key] ?? ""),
  }));

  const modules = (merged.modules ?? {}) as Record<string, boolean>;
  const showClientSignature = Boolean(modules.client_signature || modules.double_signature);

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 space-y-6 text-neutral-900">
      <header className="space-y-1 border-b border-neutral-200 pb-4">
        <p className="text-xs uppercase tracking-widest text-amber-800">S·CORP · acte confidentiel</p>
        <h1 className="text-xl font-semibold">{template.title}</h1>
        <p className="text-sm text-neutral-600">{act.title}</p>
      </header>
      <LegalActClientContributeForm
        token={token}
        templateKey={act.templateKey}
        documentTitle={template.documentTitle}
        guidance={getClientContributeGuidance(act.templateKey)}
        editors={getClientContributeEditors(act.templateKey)}
        editableKeys={getClientEditableKeys(act.templateKey)}
        readonlyFields={readonlyFields}
        fieldDefs={catalog.fieldDefs}
        initialParams={visible}
        signatureFonts={loadSignatureFontCatalog()}
        showClientSignature={showClientSignature}
      />
    </main>
  );
}