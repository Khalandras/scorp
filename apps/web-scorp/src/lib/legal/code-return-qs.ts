export function buildCodeReturnQs(opts: {
  q?: string;
  work?: string;
  pinMatter?: string;
  corpus?: string;
  page?: number;
  chapter?: string;
}): string {
  const p = new URLSearchParams();
  if (opts.corpus) p.set("corpus", opts.corpus);
  if (opts.work) p.set("work", opts.work);
  if (opts.q) p.set("q", opts.q);
  if (opts.pinMatter) p.set("pinMatter", opts.pinMatter);
  if (opts.page && opts.page > 1) p.set("page", String(opts.page));
  if (opts.chapter) p.set("chapter", opts.chapter);
  return p.toString();
}