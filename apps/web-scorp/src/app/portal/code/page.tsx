import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { CodeArticleListItem } from "@/components/portal/code/CodeArticleListItem";
import { CodeChapterNav } from "@/components/portal/code/CodeChapterNav";
import { buildChapterTree } from "@/components/portal/code/code-chapter-nav";
import { CodeCollisionNotice } from "@/components/portal/code/CodeCollisionNotice";
import { CodeLibraryToolbar } from "@/components/portal/code/CodeLibraryToolbar";
import { CodePageHeading } from "@/components/portal/code/CodePageHeading";
import { CodeWorkTabs } from "@/components/portal/CodeWorkTabs";
import { editorialPrismaFilters, isTechnicalImportRow } from "@/lib/legal/code-editorial";
import { corpusCookieName, resolveCorpusKey } from "@/lib/legal/legal-corpus";
import { expandQueryTerms, highlightExcerpt, searchArticles } from "@/lib/legal/legal-search";
import {
  PAGE_SIZE,
  WORK_ALL,
  resolveWorkScope,
  workLabel,
  type LegalWorkKey,
} from "@/lib/legal/works";
import {
  SEVEN_CODES_SHEET_LINK_LABEL,
  SEVEN_CODES_SPREADSHEET_URL,
} from "@/content/seven-legal";
import { MobileRevealList } from "@/components/ui/MobileRevealList";
import { requireMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

function corpusSheetLink() {
  return (
    <a
      href={SEVEN_CODES_SPREADSHEET_URL}
      className="scorp-link"
      target="_blank"
      rel="noopener noreferrer"
    >
      {SEVEN_CODES_SHEET_LINK_LABEL}
    </a>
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
    chapter?: string;
    raw?: string;
    corpus?: string;
  }>;
}) {
  await requireMinRole(SiteRole.CLIENT);
  const {
    q,
    work: workParam,
    page: pageParam,
    pinMatter,
    chapter: chapterParam,
    raw: rawParam,
    corpus: corpusParam,
  } = await searchParams;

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
  const { tab, scopeAll, legacyRedirect } = resolveWorkScope(workParam);
  const workTab = scopeAll ? WORK_ALL : tab;
  const page = Math.max(1, Number(pageParam) || 1);
  const skip = (page - 1) * PAGE_SIZE;
  const query = (q ?? "").trim();
  const chapterFilter = chapterParam?.trim() || "";
  const showRaw = rawParam === "1";

  if (legacyRedirect && workParam) {
    const params = new URLSearchParams();
    params.set("work", tab);
    if (query) params.set("q", query);
    if (pinMatter) params.set("pinMatter", pinMatter);
    if (chapterFilter) params.set("chapter", chapterFilter);
    if (showRaw) params.set("raw", "1");
    if (page > 1) params.set("page", String(page));
    redirect(`/portal/code?${params.toString()}`);
  }

  const articleQs = () => {
    const p = new URLSearchParams();
    p.set("corpus", corpusKey);
    if (pinMatter) p.set("pinMatter", pinMatter);
    const s = p.toString();
    return s ? `?${s}` : "";
  };

  const articleHref = (slug: string) => `/portal/code/article/${slug}${articleQs()}`;

  const appendCommonParams = (params: URLSearchParams) => {
    params.set("work", workTab);
    params.set("corpus", corpusKey);
    if (query) params.set("q", query);
    if (pinMatter) params.set("pinMatter", pinMatter);
    if (chapterFilter) params.set("chapter", chapterFilter);
    if (showRaw) params.set("raw", "1");
  };

  const baseQs = () => {
    const params = new URLSearchParams();
    appendCommonParams(params);
    return params.toString();
  };

  const paginationHref = (p: number) => {
    const params = new URLSearchParams();
    appendCommonParams(params);
    if (p > 1) params.set("page", String(p));
    return `/portal/code?${params.toString()}`;
  };

  const pinBanner = pinMatter ? (
    <p className="portal-card mt-4 border-[var(--scorp-gold)] p-4 text-sm text-[var(--scorp-text)]">
      Mode épinglage : utilisez « Épingler à l&apos;affaire » sur une carte ou ouvrez la fiche article.{" "}
      <Link href={`/portal/matters/${pinMatter}`} className="scorp-link">
        Retour dossier
      </Link>
    </p>
  ) : null;

  if (query) {
    const scope = scopeAll ? "all" : "work";
    const { hits, uniqueSlug, resolvedReference } = await searchArticles({
      q: query,
      scope,
      workKey: scopeAll ? null : tab,
      corpusKey,
      limit: PAGE_SIZE + 1,
      offset: skip,
    });
    if (page === 1 && uniqueSlug) {
      redirect(articleHref(uniqueSlug));
    }
    const filteredHits = showRaw
      ? hits
      : hits.filter((h) => !isTechnicalImportRow({ reference: h.reference, title: h.title, body: h.body }));
    const hasMore = filteredHits.length > PAGE_SIZE;
    const pageHits = filteredHits.slice(0, PAGE_SIZE);
    const terms = expandQueryTerms(query);
    const collisionWorks = resolvedReference
      ? [...new Set(pageHits.map((h) => h.workKey))]
      : [];

    return (
      <PortalPageFrame title="Bibliothèque juridique" kicker="Code" headingLayout="inline">
        <CodePageHeading titleHidden subtitle="Résultats de recherche" />
        {pinBanner}
        <CodeWorkTabs work={workTab} q={query} corpusKey={corpusKey} />
        <p className="mt-3 text-xs text-[var(--scorp-muted)]">
          {scopeAll ? "Toute la collection" : workLabel(tab)} · {pageHits.length} résultat
          {pageHits.length !== 1 ? "s" : ""} pour « {query} »
          {page > 1 ? ` · page ${page}` : ""} · {corpusSheetLink()}
        </p>
        <CodeLibraryToolbar
          work={tab}
          workTab={workTab}
          pinMatter={pinMatter}
          scopeAll={scopeAll}
          showRaw={showRaw}
          defaultQ={query}
          corpusKey={corpusKey}
        />
        {resolvedReference ? (
          <CodeCollisionNotice reference={resolvedReference} workKeys={collisionWorks} />
        ) : null}
        <p className="portal-code-section-label mt-6">Articles</p>
        <ul className="mt-2 space-y-3">
          {pageHits.map((a) => (
            <li key={a.id}>
              <CodeArticleListItem
                article={{
                  id: a.id,
                  slug: a.slug,
                  reference: a.reference,
                  title: a.title,
                  workKey: a.workKey,
                  body: a.body,
                }}
                href={articleHref(a.slug)}
                pinMatter={pinMatter}
                excerptHtml={a.excerpt ? highlightExcerpt(a.excerpt, terms) : undefined}
              />
            </li>
          ))}
        </ul>
        {pageHits.length === 0 ? (
          <p className="mt-6 text-sm text-[var(--scorp-muted)]">Aucun article pour ces critères.</p>
        ) : null}
        {(page > 1 || hasMore) && (
          <nav className="mt-10 flex flex-wrap items-center gap-4 text-sm" aria-label="Pagination">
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
        )}
      </PortalPageFrame>
    );
  }

  const editorialAnd = editorialPrismaFilters(showRaw);
  const where = {
    corpusKey,
    ...(scopeAll ? {} : { workKey: tab }),
    ...(chapterFilter && !scopeAll ? { chapterPath: chapterFilter } : {}),
    ...(editorialAnd.length > 0 ? { AND: editorialAnd } : {}),
  };

  const chapterTree =
    !scopeAll && tab ? await buildChapterTree(tab as LegalWorkKey, showRaw, corpusKey) : [];

  const [articles, total] = await Promise.all([
    scorpDb.legalArticle.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { reference: "asc" }],
      skip,
      take: PAGE_SIZE,
      select: {
        id: true,
        slug: true,
        reference: true,
        title: true,
        body: true,
        workKey: true,
      },
    }),
    scorpDb.legalArticle.count({ where }),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const showChapterSidebar = !scopeAll && chapterTree.length > 0;

  const listContent = (
    <>
      <p className="portal-code-section-label">Articles</p>
      <MobileRevealList
        as="ul"
        className="mt-2 space-y-3"
        resetKey={`${workTab}|${chapterFilter}|${showRaw}|${page}`}
        items={articles.map((a) => ({
          key: a.id,
          node: (
            <CodeArticleListItem article={a} href={articleHref(a.slug)} pinMatter={pinMatter} />
          ),
        }))}
      />
      {articles.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--scorp-muted)]">Aucun article pour ces critères.</p>
      ) : null}
      {pageCount > 1 ? (
        <nav className="mt-10 flex flex-wrap items-center gap-4 text-sm" aria-label="Pagination">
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
    </>
  );

  return (
    <PortalPageFrame title="Bibliothèque juridique" kicker="Code" headingLayout="inline">
      {pinBanner}
      <CodeWorkTabs work={workTab} corpusKey={corpusKey} />
      <p className="mt-3 text-xs text-[var(--scorp-muted)]">
        {scopeAll ? "Toute la collection" : workLabel(tab)}
        {chapterFilter ? ` · ${chapterFilter}` : ""} · {total} article{total !== 1 ? "s" : ""} ·{" "}
        {corpusSheetLink()}
      </p>
      <CodeLibraryToolbar
        work={tab}
        workTab={workTab}
        pinMatter={pinMatter}
        scopeAll={scopeAll}
        showRaw={showRaw}
        corpusKey={corpusKey}
      />
      <div
        className={`portal-code-layout-grid mt-6 ${showChapterSidebar ? "portal-code-layout-grid--with-chapters" : ""}`}
      >
        {showChapterSidebar ? (
          <CodeChapterNav
            chapters={chapterTree}
            activeChapter={chapterFilter || undefined}
            baseQs={baseQs()}
            pinQs={articleQs()}
          />
        ) : null}
        <div className="min-w-0">{listContent}</div>
      </div>
    </PortalPageFrame>
  );
}