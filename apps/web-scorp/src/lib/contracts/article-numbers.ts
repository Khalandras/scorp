const HEADING_RE = /^##\s+(?:\d+\.\s*)?(.+)$/m;

function isSignaturesSection(chunk: string): boolean {
  return /^##\s+.*[Ss]ignatures/m.test(chunk);
}

function replaceHeadingNum(chunk: string, n: number): string {
  const m = chunk.match(HEADING_RE);
  if (!m) return chunk;
  return chunk.replace(HEADING_RE, `## ${n}. ${m[1]}`);
}

/** Numérote jusqu'à Signatures inclus (dernier article). Certification et suites non renumérotées. */
export function applyArticleNumbers(sections: string[], layout: "full" | "sheet"): string[] {
  if (layout === "sheet") return sections;

  const sigIdx = sections.findIndex(isSignaturesSection);
  if (sigIdx < 0) return sections;

  const out: string[] = [];
  let n = 1;
  for (let i = 0; i <= sigIdx; i += 1) {
    const chunk = sections[i]!;
    if (HEADING_RE.test(chunk)) {
      out.push(replaceHeadingNum(chunk, n));
      n += 1;
    } else {
      out.push(chunk);
    }
  }
  for (let i = sigIdx + 1; i < sections.length; i += 1) {
    out.push(sections[i]!);
  }
  return out;
}