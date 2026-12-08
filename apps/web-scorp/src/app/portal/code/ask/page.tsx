import Link from "next/link";
import { cookies } from "next/headers";
import { AskSourceList } from "@/components/portal/AskSourceList";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { CodeSearchPanel } from "@/components/portal/CodeSearchPanel";
import { facadeCode } from "@/content/facade";
import { corpusCookieName, resolveCorpusKey } from "@/lib/legal/legal-corpus";
import { buildExtractiveSummary, expandQueryTerms, searchArticles } from "@/lib/legal/legal-search";
import { WORK_ALL, resolveWorkScope } from "@/lib/legal/works";
import { requireMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export default async function CodeAskPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; work?: string; pinMatter?: string; corpus?: string }>;
}) {
  await requireMinRole(SiteRole.CLIENT);
  const { q, work: workParam, pinMatter, corpus: corpusParam } = await searchParams;
  const { tab, scopeAll } = resolveWorkScope(workParam);
  const query = (q ?? "").trim();

  const cookieStore = await cookies();
  let matterCorpus: string | null = null;
  if (pinMatter) {
    const matter = await scorpDb.matter.findUnique({
      where: { id: pinMatter },
      select: { legalCorpusKey: true },
    });
    matterCorpus = matter?.legalCorpusKey ?? null;
  }
  const corpusKey = resolveCorpusKey({
    queryCorpus: corpusParam,
    cookieCorpus: cookieStore.get(corpusCookieName())?.value,
    matterCorpus,
  });

  const scope = scopeAll ? "all" : "work";
  const workKey = scopeAll ? null : tab;

  const { hits } = query
    ? await searchArticles({ q: query, scope, workKey, corpusKey, limit: 15 })
    : { hits: [] };

  const terms = query ? expandQueryTerms(query) : [];
  const bullets = buildExtractiveSummary(hits, query);

  const backWork = scopeAll ? WORK_ALL : tab;
  const backParams = new URLSearchParams({ work: backWork, corpus: corpusKey });
  if (query) backParams.set("q", query);
  if (pinMatter) backParams.set("pinMatter", pinMatter);

  const askReturnQs = { q: query, work: backWork, pinMatter, corpus: corpusKey };

  return (
    <PortalPageFrame
      title={facadeCode.askTitle}
      kicker={facadeCode.askKicker}
      breadcrumb={
        <Link href={`/portal/code?${backParams.toString()}`} className="scorp-link">
          {facadeCode.askBack}
        </Link>
      }
    >
      <p className="text-sm text-[var(--scorp-muted)]">{facadeCode.askIntro}</p>

      <CodeSearchPanel
        defaultQ={query}
        work={tab}
        pinMatter={pinMatter}
        scopeAll={scopeAll}
        corpusKey={corpusKey}
      />

      {query && bullets.length > 0 ? (
        <section className="portal-card scorp-card-lift mt-8 p-6">
          <h2 className="font-display text-lg text-[var(--scorp-gold)]">Synthèse indicative</h2>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">D’après le corpus :</p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-[var(--scorp-text)]">
            {bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {query ? (
        <section className="mt-10">
          <h2 className="font-display text-lg text-[var(--scorp-gold)]">{facadeCode.askSources}</h2>
          <AskSourceList hits={hits} terms={terms} askReturnQs={askReturnQs} corpusKey={corpusKey} />
        </section>
      ) : (
        <p className="mt-8 text-sm text-[var(--scorp-muted)]">Saisissez une question ou un mot-clé.</p>
      )}

      <p className="mt-8 text-xs text-[var(--scorp-muted)]">{facadeCode.askDisclaimer}</p>

      <Link href={`/portal/code?${backParams.toString()}`} className="mt-6 inline-block text-sm scorp-link">
        {facadeCode.askBack}
      </Link>
    </PortalPageFrame>
  );
}