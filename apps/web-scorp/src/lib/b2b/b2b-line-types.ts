export type B2bOfferingLineType =
  | "money"
  | "discount"
  | "in_kind_quota"
  | "in_kind_credit"
  | "custom_article";

export type B2bOfferingDirection = "a_to_b" | "b_to_a";

export type B2bCustomArticle = {
  id: string;
  title: string;
  body: string;
  sortOrder?: number;
};

export function defaultLineType(
  line: { lineType?: string; unitPrice?: number; discountPercent?: number },
): B2bOfferingLineType {
  if (
    line.lineType === "money" ||
    line.lineType === "discount" ||
    line.lineType === "in_kind_quota" ||
    line.lineType === "in_kind_credit" ||
    line.lineType === "custom_article"
  ) {
    return line.lineType;
  }
  const pct = Number(line.discountPercent ?? 0);
  if (Number.isFinite(pct) && pct > 0) return "discount";
  return "money";
}