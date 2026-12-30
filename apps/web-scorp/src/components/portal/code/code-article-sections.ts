export type ArticleSection = { id: string; label: string; start: number; end: number };

const SECTION_HEAD = /^(\d{1,4}(?:-\d+)+)\s*[.:)\-–]?\s*(.*)$/gm;

export function parseArticleSections(body: string): { sections: ArticleSection[]; hasSections: boolean } {
  const matches: { index: number; id: string; label: string }[] = [];
  let m: RegExpExecArray | null;
  const re = new RegExp(SECTION_HEAD.source, "gm");
  while ((m = re.exec(body)) !== null) {
    const id = m[1]!;
    const rest = (m[2] ?? "").trim();
    matches.push({ index: m.index, id, label: rest ? `${id} ${rest.slice(0, 80)}` : id });
  }
  if (matches.length < 2) {
    return { sections: [], hasSections: false };
  }
  const sections: ArticleSection[] = matches.map((hit, i) => ({
    id: `sec-${hit.id}`,
    label: hit.label,
    start: hit.index,
    end: i + 1 < matches.length ? matches[i + 1]!.index : body.length,
  }));
  return { sections, hasSections: true };
}

export function sliceSectionBody(body: string, section: ArticleSection): string {
  return body.slice(section.start, section.end).trim();
}