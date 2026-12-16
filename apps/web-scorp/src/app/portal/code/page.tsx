import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { CodeCorpusSwitcher } from "@/components/portal/CodeCorpusSwitcher";
import { CodeSearchPanel } from "@/components/portal/CodeSearchPanel";
import { CodeWorkTabs } from "@/components/portal/CodeWorkTabs";
import {
  corpusCookieName,
  listCorpora,
  resolveCorpusKey,
} from "@/lib/legal/legal-corpus";
import { highlightTermsForQuery, searchArticles } from "@/lib/legal/legal-search";
import { findInfractionForArticle } from "@/lib/legal/legal-article-infraction";
import { neighborsBySlug } from "@/lib/legal/legal-article-neighbors";
import { buildCodeReturnQs } from "@/lib/legal/code-return-qs";
import { listChapterTree } from "@/lib/legal/legal-chapter-tree";
import { CodePinnedBar } from "@/components/portal/code/CodePinnedBar";
import { CodeChapterSidebar } from "@/components/portal/code/CodeChapterSidebar";
import { CodeSearchResultsWithPins } from "@/components/portal/code/CodeSearchResultsWithPins";
import {
  PAGE_SIZE,
  WORK_ALL,
  resolveWorkScope,
  workLabel,
} from "@/lib/legal/works";
import {
  SEVEN_CODES_PORTAL_TITLE,
  SEVEN_CODES_SHEET_LINK_LABEL,
  SEVEN_CODES_SPREADSHEET_URL,
} from "@/content/seven-legal";
import { facadeCode } from "@/content/facade";
import { requireMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

function CodeCorpusIntro() {
  return (
    <p className="text-sm text-[var(--scorp-muted)]">
      {SEVEN_CODES_PORTAL_TITLE} · corpus indexé des éditions consultables au cabinet.{" "}
      <a
        href={SEVEN_CODES_SPREADSHEET_URL}
        className="scorp-link"
        target="_blank"
        rel="noopener noreferrer"
      >
        {SEVEN_CODES_SHEET_LINK_LABEL}
      </a>
    </p>
  );
}

export default async function CodeLibraryPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    work?: string;
    page?: string;
    pinMatter?: string;
    corpus?: string;
    chapter?: string;
  }>;
}) {
  await requireMinRole(SiteRole.CLIENT);
  const { q, work: workParam, page: pageParam, pinMatter, corpus: corpusParam, chapter: chapterParam } =
    await searchParams;
  const chapterFilter = chapterParam?.trim() || "";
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
  const corpora = listCorpora();

  const baseParams = () => {
    const p = new URLSearchParams();
    p.set("corpus", corpusKey);
    return p;
  };
  const { tab, scopeAll, legacyRedirect } = resolveWorkScope(workParam);
  const workTab = scopeAll ? WORK_ALL : tab;
  const page = Math.max(1, Number(pageParam) || 1);
  const skip = (page - 1) * PAGE_SIZE;
  const query = (q ?? "").trim();

  if (legacyRedirect && workParam) {
    const params = baseParams();
    params.set("work", tab);
    if (query) params.set("q", query);
    if (pinMatter) params.set("pinMatter", pinMatter);
    if (page > 1) params.set("page", String(page));
    redirect(`/portal/code?${params.toString()}`);
  }

  const articleHref = (slug: string) => {
    const qs = buildCodeReturnQs({
      corpus: corpusKey,
      work: workTab,
      q: query || undefined,
      pinMatter,
      page: page > 1 ? page : undefined,
      chapter: chapterFilter || undefined,
    });
    return `/portal/code/article/${slug}?${qs}`;
  };

  const paginationHref = (p: number) => {
    const params = baseParams();
    params.set("work", workTab);
    if (query) params.set("q", query);
    if (pinMatter) params.set("pinMatter", pinMatter);
    if (chapterFilter) params.set("chapter", chapterFilter);
    if (p > 1) params.set("page", String(p));
    return `/portal/code?${params.toString()}`;
  };

  const switcherQs = () => {
    const p = baseParams();
    p.set("work", workTab);
    if (query) p.set("q", query);
    if (pinMatter) p.set("pinMatter", pinMatter);
    if (page > 1) p.set("page", String(page));
    return p.toString();
  };

  const libraryQs = buildCodeReturnQs({
    q: query || undefined,
    work: workTab,
    corpus: corpusKey,
    pinMatter,
    page,
    chapter: chapterFilter || undefined,
  });

  const chapterTree = !scopeAll ? await listChapterTree(corpusKey, tab) : [];

  const chapterSidebarQs = buildCodeReturnQs({
    q: query || undefined,
    work: workTab,
    corpus: corpusKey,
    pinMatter,
    page: page > 1 ? page : undefined,
  });

  const browseIntro = (
    <>
      <CodePinnedBar corpusKey={corpusKey} articleHrefFor={articleHref} />
      <CodeCorpusIntro />
      <CodeCorpusSwitcher corpora={corpora} activeCorpusKey={corpusKey} searchString={switcherQs()} />
      {pinMatter ? (
        <p className="portal-card mt-4 border-[var(--scorp-gold)] p-4 text-sm text-[var(--scorp-text)]">
          Mode épinglage : ouvrez un article puis utilisez « Épingler au dossier ».{" "}
          <Link href={`/portal/matters/${pinMatter}`} className="scorp-link">
            Retour dossier
          </Link>
        </p>
      ) : null}
      <CodeWorkTabs work={workTab} q={query || undefined} corpusKey={corpusKey} />
      <CodeSearchPanel
        defaultQ={query}
        work={tab}
        pinMatter={pinMatter}
        scopeAll={scopeAll}
        corpusKey={corpusKey}
      />
    </>
  );

  if (query) {
    const scope = scopeAll ? "all" : "work";
    const { hits: pageHits, totalCount } = await searchArticles({
      q: query,
      scope,
      workKey: scopeAll ? null : tab,
      corpusKey,
      limit: PAGE_SIZE,
      offset: skip,
    });
    const hasMore = skip + pageHits.length < totalCount;
    const terms = highlightTermsForQuery(query);
    const neighborMap = await neighborsBySlug(pageHits, corpusKey);
    const neighborsRecord = Object.fromEntries(neighborMap);
    const resultHits = pageHits.map((h) => ({
      id: h.id,
      slug: h.slug,
      reference: h.reference,
      title: h.title,
      workKey: h.workKey,
      chapterPath: h.chapterPath,
      body: h.body,
      infraction: findInfractionForArticle(h.reference, corpusKey),
    }));

    return (
      <PortalPageFrame title="Bibliothèque juridique" kicker="Code">
        {browseIntro}
        <p className="mt-4 text-xs text-[var(--scorp-muted)]">
          {scopeAll ? "Toute la collection" : workLabel(tab)} · {totalCount} {facadeCode.articlesFound}{" "}
          (recherche « {query} »){page > 1 ? ` · page ${page}` : ""}
        </p>

        <div className="mt-4 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-6">
          {!scopeAll ? (
            <CodeChapterSidebar chapters={chapterTree} baseQs={chapterSidebarQs} activeChapter={chapterFilter} />
          ) : null}
          <div>
            <CodeSearchResultsWithPins
              hits={resultHits}
              highlightTerms={terms}
              corpusKey={corpusKey}
              pinMatter={pinMatter}
              articleHrefFor={articleHref}
              libraryQs={libraryQs}
              neighborsBySlug={neighborsRecord}
            />
            {pageHits.length === 0 ? (
              <p className="mt-6 text-sm text-[var(--scorp-muted)]">Aucun article pour ces critères.</p>
            ) : null}
            {(page > 1 || hasMore) ? (
              <nav className="mt-4 flex flex-wrap items-center gap-4 text-sm" aria-label="Pagination">
                {page > 1 ? (
                  <Link href={paginationHref(page - 1)} className="scorp-link">
                    Page précédente
                  </Link>
                ) : null}
                <span className="text-[var(--scorp-muted)]">Page {page}</span>
                {hasMore ? (
                  <Link href={paginationHref(page + 1)} className="scorp-link">
                    Page suivante
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </div>
        </div>
      </PortalPageFrame>
    );
  }

  const where = scopeAll
    ? { corpusKey }
    : {
        corpusKey,
        workKey: tab,
        ...(chapterFilter ? { chapterPath: chapterFilter } : {}),
      };
  const [articles, total] = await Promise.all([
    scorpDb.legalArticle.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { reference: "asc" }],
      skip,
      take: PAGE_SIZE,
    }),
    scorpDb.legalArticle.count({ where }),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  let lastChapter = "";
  let lastWork = "";

  return (
    <PortalPageFrame title="Bibliothèque juridique" kicker="Code">
      {browseIntro}

      <p className="mt-4 text-xs text-[var(--scorp-muted)]">
        {scopeAll ? "Toute la collection" : workLabel(tab)} · {total} article{total !== 1 ? "s" : ""}
      </p>

      <div className="mt-4 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-6">
        {!scopeAll ? (
          <CodeChapterSidebar chapters={chapterTree} baseQs={chapterSidebarQs} activeChapter={chapterFilter} />
        ) : null}
        <div className="mt-6 space-y-2">
        {articles.map((a) => {
          const showWork = scopeAll && a.workKey !== lastWork;
          if (showWork) {
            lastWork = a.workKey;
            lastChapter = "";
          }
          const showChapter = a.chapterPath && a.chapterPath !== lastChapter;
          if (showChapter) lastChapter = a.chapterPath!;
          return (
            <div key={a.id}>
              {showWork ? (
                <h2 className="font-display mb-3 mt-4 text-xl text-white first:mt-0">{workLabel(a.workKey)}</h2>
              ) : null}
              {showChapter ? (
                <h3 className="font-display mb-3 mt-6 text-lg text-[var(--scorp-gold)]">{a.chapterPath}</h3>
              ) : null}
              <Link
                href={articleHref(a.slug)}
                className="scorp-card-lift scorp-focus-ring portal-card mb-2 block p-4 text-sm transition-colors hover:border-[var(--scorp-gold)]"
              >
                <span className="text-[var(--scorp-gold)]">{a.reference}</span>
                <span className="text-[var(--scorp-muted)]"> · </span>
                <span className="text-[var(--scorp-text)]">{a.title}</span>
              </Link>
            </div>
          );
        })}
        </div>
      </div>

      {articles.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--scorp-muted)]">Aucun article pour ces critères.</p>
      ) : null}

      {pageCount > 1 ? (
        <nav className="mt-4 flex flex-wrap items-center gap-4 text-sm" aria-label="Pagination">
          {page > 1 ? (
            <Link href={paginationHref(page - 1)} className="scorp-link">
              Page précédente
            </Link>
          ) : null}
          <span className="text-[var(--scorp-muted)]">
            Page {page} / {pageCount}
          </span>
          {page < pageCount ? (
            <Link href={paginationHref(page + 1)} className="scorp-link">
              Page suivante
            </Link>
          ) : null}
        </nav>
      ) : null}
    </PortalPageFrame>
  );
}
