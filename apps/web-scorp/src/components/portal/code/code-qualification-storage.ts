export const CODE_QUAL_BASKET_KEY = "scorp-code-qual-basket";

export type CodeQualItem = {
  slug: string;
  reference: string;
  title: string;
  workKey: string;
};

export function readCodeQualBasket(): CodeQualItem[] {
  if (typeof sessionStorage === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(CODE_QUAL_BASKET_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CodeQualItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((i) => i?.slug && i?.reference);
  } catch {
    return [];
  }
}

export function writeCodeQualBasket(items: CodeQualItem[]) {
  sessionStorage.setItem(CODE_QUAL_BASKET_KEY, JSON.stringify(items.slice(0, 40)));
  window.dispatchEvent(new CustomEvent("scorp-code-qual-change"));
}

export function addToCodeQualBasket(item: CodeQualItem) {
  const prev = readCodeQualBasket().filter((x) => x.slug !== item.slug);
  writeCodeQualBasket([item, ...prev]);
}

export function removeFromCodeQualBasket(slug: string) {
  writeCodeQualBasket(readCodeQualBasket().filter((x) => x.slug !== slug));
}

export function formatQualCitation(item: CodeQualItem): string {
  const title = item.title !== item.reference ? ` · ${item.title}` : "";
  return `${item.reference}${title}`;
}

export function formatQualCitationBlock(items: CodeQualItem[]): string {
  return items.map(formatQualCitation).join("\n");
}