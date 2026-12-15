import { defaultLineType, type B2bOfferingLineType } from "@/lib/b2b/b2b-line-types";
import type { SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";

export function formatB2bSelectedLineSummary(line: SelectedOfferingLine): string {
  const label = line.label?.trim() || "Prestation";
  const lt = defaultLineType(line);
  if (lt === "money") {
    const qty = line.quantity ?? 1;
    const sub = (line.unitPrice ?? 0) * qty;
    return `${label} · ${sub.toLocaleString("fr-FR")} USD`;
  }
  if (lt === "discount") {
    const pct = Number(line.discountPercent ?? line.unitPrice ?? 0);
    return `${label} · remise ${pct} %`;
  }
  if (lt === "in_kind_quota") {
    const qty = Number(line.quotaQuantity ?? line.quantity ?? 1);
    const period = String(line.periodLabel ?? "période").trim();
    return `${label} · ${qty} prestation(s) / ${period}`;
  }
  if (lt === "in_kind_credit") {
    const cap = Number(line.creditAmountUsd ?? line.unitPrice ?? 0);
    return `${label} · crédit jusqu'à ${cap.toLocaleString("fr-FR")} USD`;
  }
  if (lt === "custom_article") {
    return `${label} · article personnalisé`;
  }
  return `${label} · ${line.unitPrice ?? 0} USD`;
}