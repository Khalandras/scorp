import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brand } from "@/content/brand";
import { publicEngagementMandatJpegUrl } from "@/lib/contracts/engagements/engagement-render-storage";
import { ClientEngagementStatus, scorpDb } from "@khalandras/db-scorp";
import { MandatShareCopyButton } from "./mandat-share-copy-button";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function EngagementMandatSharePage({ params }: Props) {
  const { id } = await params;
  const row = await scorpDb.clientEngagement.findUnique({
    where: { id },
    select: {
      status: true,
      title: true,
      clientLabel: true,
      finalizedAt: true,
      organization: { select: { displayName: true, legalName: true } },
    },
  });
  if (!row || row.status !== ClientEngagementStatus.FINAL) notFound();

  const img = publicEngagementMandatJpegUrl(id);
  const cacheV = row.finalizedAt?.getTime() ?? 0;
  const bust = (url: string) => (cacheV ? `${url}?v=${cacheV}` : url);
  const client = row.clientLabel?.trim() || row.organization?.displayName || row.organization?.legalName || "Mandant";

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-10 text-neutral-900">
      <header className="space-y-2 border-b border-neutral-200 pb-6">
        <p className="text-xs uppercase tracking-widest text-amber-800">Certifié · S·CORP</p>
        <h1 className="text-2xl font-semibold">{row.title}</h1>
        <p className="text-lg">{client}</p>
      </header>

      <section className="space-y-4">
        <MandatShareCopyButton url={bust(img)} />
        <div className="max-h-[85vh] overflow-y-auto rounded border border-neutral-200 bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bust(img)} alt="Mandat cabinet" className="w-full object-contain" />
        </div>
      </section>

      <p className="text-xs leading-relaxed text-neutral-500">
        Mandat transmis via l&apos;espace {brand.siteHost}.
        Sinclair Corporation · Cabinet juridique &amp; stratégique.
      </p>
    </main>
  );
}