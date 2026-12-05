import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicB2bFullStackedUrl } from "@/lib/b2b/b2b-render-storage";
import { isB2bPublicDeliverableStatus } from "@/lib/b2b/serve-b2b-deliverable";
import { scorpDb } from "@khalandras/db-scorp";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function B2bAgreementSharePage({ params }: Props) {
  const { id } = await params;
  const row = await scorpDb.interOrgAgreement.findUnique({
    where: { id },
    include: {
      authorOrg: { select: { displayName: true, legalName: true } },
      counterpartyOrg: { select: { displayName: true, legalName: true } },
    },
  });
  if (!row || !isB2bPublicDeliverableStatus(row.status)) notFound();

  const img = (row.sheetPageCount ?? 0) > 0 ? publicB2bFullStackedUrl(id) : null;
  const cacheV = row.sheetUpdatedAt?.getTime() ?? 0;
  const bust = (url: string) => (cacheV ? `${url}?v=${cacheV}` : url);

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-10 text-neutral-900">
      <header className="space-y-2 border-b border-neutral-200 pb-6">
        <p className="text-xs uppercase tracking-widest text-amber-800">Convention inter-structures · S·CORP</p>
        <h1 className="text-2xl font-semibold">{row.title}</h1>
        <p className="text-sm text-neutral-600">
          {row.authorOrg.displayName ?? row.authorOrg.legalName} ↔{" "}
          {row.counterpartyOrg.displayName ?? row.counterpartyOrg.legalName}
        </p>
      </header>

      {row.sheetRasterStatus === "FAILED" && (
        <p className="rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          Les images de cette convention ne sont pas encore disponibles.
        </p>
      )}

      {img ? (
        <div className="max-h-[85vh] overflow-y-auto rounded border border-neutral-200 bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bust(img)} alt="Convention inter-structures" className="w-full object-contain" />
        </div>
      ) : null}

      <p className="text-xs leading-relaxed text-neutral-500">
        Document établi dans le cadre du portail S·CORP. Ce lien ne remplace pas un conseil juridique personnalisé.
      </p>
    </main>
  );
}