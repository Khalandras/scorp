import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  publicContractFicheStackedUrl,
  publicContractFullStackedUrl,
} from "@/lib/contracts/contract-render-storage";
import { payloadFromJson } from "@/lib/contracts/contract-db";
import { scorpDb } from "@khalandras/db-scorp";
import { ShareFicheCopyButton } from "./share-fiche-copy-button";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function ContractSharePage({ params }: Props) {
  const { id } = await params;
  const contract = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!contract || contract.status !== "FINAL") notFound();

  const payload = payloadFromJson(contract.payloadJson);
  const fichePages = contract.sheetFichePageCount ?? 0;
  const fullPages = contract.sheetFullPageCount ?? contract.sheetPageCount ?? 0;
  const ficheImg = fichePages > 0 ? publicContractFicheStackedUrl(id) : null;
  const fullImg = fullPages > 0 ? publicContractFullStackedUrl(id) : null;
  const cacheV = contract.sheetUpdatedAt?.getTime() ?? 0;
  const bust = (url: string) => (cacheV ? `${url}?v=${cacheV}` : url);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 space-y-8 text-neutral-900">
      <header className="space-y-2 border-b border-neutral-200 pb-6">
        <p className="text-xs uppercase tracking-widest text-amber-800">Certifié · S·CORP</p>
        <h1 className="text-2xl font-semibold">{payload.employer.tradeName}</h1>
        <p className="text-lg">
          {payload.employee.civility} {payload.employee.fullName}
        </p>
        <p className="text-sm text-neutral-600">
          {payload.contract.jobTitle} · {payload.sector.labelFr}
        </p>
      </header>

      {contract.sheetRasterStatus === "FAILED" && (
        <p className="rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          Les images de ce contrat ne sont pas encore disponibles. L&apos;employeur doit relancer la génération depuis
          le portail S·CORP.
        </p>
      )}

      {(ficheImg || fullImg) && (
        <section className="space-y-6">
          {ficheImg && (
            <figure className="space-y-3">
              <figcaption className="text-sm font-medium">Fiche salarié</figcaption>
              <ShareFicheCopyButton url={bust(ficheImg)} />
              <div className="max-h-[85vh] overflow-y-auto rounded border border-neutral-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={bust(ficheImg)} alt="Fiche d'embauche" className="w-full object-contain" />
              </div>
            </figure>
          )}
          {fullImg && fullPages > 0 && (
            <details className="rounded border border-neutral-200 bg-neutral-50/80 p-4">
              <summary className="cursor-pointer text-sm font-medium text-neutral-900">
                Contrat intégral (dossier juridique)
              </summary>
              <p className="mt-2 text-xs text-neutral-600 leading-relaxed">
                Document complet pour patron, avocat ou IRS. En cas de litige, référez-vous aux articles numérotés du
                contrat détaillé, pas seulement à cette fiche.
              </p>
              <div className="mt-4 max-h-[85vh] overflow-y-auto rounded border border-neutral-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={bust(fullImg)} alt="Contrat de travail détaillé" className="w-full object-contain" />
              </div>
            </details>
          )}
        </section>
      )}

      <p className="text-xs text-neutral-500 leading-relaxed">
        Document préparé sous le Code du travail de San Andreas (C.T.S.A.). Ce lien ne remplace pas un conseil
        juridique personnalisé. En cas de litige, contactez votre employeur ou un avocat.
      </p>
    </main>
  );
}