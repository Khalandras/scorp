import type { B2bOfferingDirection, B2bOfferingLineType } from "@/lib/b2b/b2b-line-types";
import { defaultLineType } from "@/lib/b2b/b2b-line-types";
import type { SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";
export type OrgOfferingTerms = {
  discountPercent?: number;
  discountScope?: string;
  discountCapUsd?: number;
  quotaQuantity?: number;
  periodLabel?: string;
  serviceLabel?: string;
  creditAmountUsd?: number;
  articleBody?: string;
};

export type OrgOfferingRow = {
  id: string;
  label: string;
  description: string;
  unitPrice: number;
  unit: string;
  lineType?: B2bOfferingLineType | string | null;
  termsJson?: unknown;
};

function parseTerms(json: unknown): OrgOfferingTerms {
  if (!json || typeof json !== "object" || Array.isArray(json)) return {};
  return json as OrgOfferingTerms;
}

export function orgOfferingLineType(row: OrgOfferingRow): B2bOfferingLineType {
  const lt = row.lineType;
  if (
    lt === "money" ||
    lt === "discount" ||
    lt === "in_kind_quota" ||
    lt === "in_kind_credit" ||
    lt === "custom_article"
  ) {
    return lt;
  }
  return "money";
}

export function orgOfferingToSelectedLine(
  offering: OrgOfferingRow,
  direction: B2bOfferingDirection,
): SelectedOfferingLine {
  const lineType = orgOfferingLineType(offering);
  const terms = parseTerms(offering.termsJson);
  const base: SelectedOfferingLine = {
    kind: "org_catalog",
    id: offering.id,
    offeringId: offering.id,
    label: offering.label,
    description: offering.description || undefined,
    unitPrice: offering.unitPrice,
    unit: offering.unit,
    lineType,
    direction,
    quantity: 1,
  };

  if (lineType === "discount") {
    const pct = Number(terms.discountPercent ?? offering.unitPrice ?? 0);
    return {
      ...base,
      unitPrice: 0,
      discountPercent: pct,
      discountScope: terms.discountScope ?? (offering.description || undefined),
      discountCapUsd: terms.discountCapUsd,
    };
  }
  if (lineType === "in_kind_quota") {
    return {
      ...base,
      unitPrice: 0,
      quotaQuantity: terms.quotaQuantity ?? 1,
      periodLabel: terms.periodLabel ?? "mois",
      serviceLabel: terms.serviceLabel ?? offering.label,
    };
  }
  if (lineType === "in_kind_credit") {
    const cap = Number(terms.creditAmountUsd ?? offering.unitPrice ?? 0);
    return {
      ...base,
      unitPrice: 0,
      creditAmountUsd: cap,
    };
  }
  if (lineType === "custom_article") {
    return {
      ...base,
      unitPrice: 0,
      articleBody: terms.articleBody ?? (offering.description || undefined),
    };
  }
  return base;
}

export function selectedLineToOrgOfferingDraft(line: SelectedOfferingLine): {
  label: string;
  description: string;
  lineType: B2bOfferingLineType;
  unitPrice: number;
  termsJson: OrgOfferingTerms | null;
} {
  const lt = defaultLineType(line);
  const label = line.label.trim();
  const description = line.description?.trim() ?? "";

  if (lt === "discount") {
    const pct = Number(line.discountPercent ?? 0);
    return {
      label,
      description,
      lineType: "discount",
      unitPrice: 0,
      termsJson: {
        discountPercent: pct,
        discountScope: line.discountScope ?? (description || undefined),
        discountCapUsd: line.discountCapUsd,
      },
    };
  }
  if (lt === "in_kind_quota") {
    return {
      label,
      description,
      lineType: "in_kind_quota",
      unitPrice: 0,
      termsJson: {
        quotaQuantity: line.quotaQuantity ?? line.quantity ?? 1,
        periodLabel: line.periodLabel,
        serviceLabel: line.serviceLabel ?? label,
      },
    };
  }
  if (lt === "in_kind_credit") {
    return {
      label,
      description,
      lineType: "in_kind_credit",
      unitPrice: 0,
      termsJson: {
        creditAmountUsd: line.creditAmountUsd ?? line.unitPrice,
      },
    };
  }
  if (lt === "custom_article") {
    return {
      label,
      description,
      lineType: "custom_article",
      unitPrice: 0,
      termsJson: {
        articleBody: line.articleBody ?? description,
      },
    };
  }
  return {
    label,
    description,
    lineType: "money",
    unitPrice: Math.round(line.unitPrice),
    termsJson: null,
  };
}

export function formatOrgOfferingChipLabel(row: OrgOfferingRow): string {
  const lt = orgOfferingLineType(row);
  const terms = parseTerms(row.termsJson);
  const label = row.label.trim() || "Offre";
  if (lt === "discount") {
    const pct = Number(terms.discountPercent ?? row.unitPrice ?? 0);
    return `${label} · ${pct} %`;
  }
  if (lt === "in_kind_quota") {
    const qty = terms.quotaQuantity ?? 1;
    const period = terms.periodLabel ?? "période";
    return `${label} · ${qty} / ${period}`;
  }
  if (lt === "in_kind_credit") {
    const cap = Number(terms.creditAmountUsd ?? row.unitPrice ?? 0);
    return `${label} · crédit ${cap.toLocaleString("fr-FR")} USD`;
  }
  if (lt === "custom_article") {
    return `${label} · article`;
  }
  return `${label} · ${row.unitPrice} USD`;
}

export type OrgOfferingCreateInput = {
  label: string;
  description: string;
  lineType: B2bOfferingLineType;
  unitPrice: number;
  unit: string;
  termsJson: OrgOfferingTerms | null;
};

function isLineType(v: string): v is B2bOfferingLineType {
  return (
    v === "money" ||
    v === "discount" ||
    v === "in_kind_quota" ||
    v === "in_kind_credit" ||
    v === "custom_article"
  );
}

export function parseOrgOfferingBody(body: {
  label?: string;
  description?: string;
  unitPrice?: number;
  unit?: string;
  lineType?: string;
  termsJson?: unknown;
}): { ok: true; data: OrgOfferingCreateInput } | { ok: false; error: string } {
  const label = body.label?.trim() ?? "";
  if (!label) return { ok: false, error: "missing_fields" };

  const lineTypeRaw = body.lineType?.trim() || "money";
  if (!isLineType(lineTypeRaw)) return { ok: false, error: "invalid_line_type" };

  const terms = parseTerms(body.termsJson);
  const description = body.description?.trim() ?? "";
  const unit = body.unit?.trim() || "forfait";

  if (lineTypeRaw === "money") {
    const unitPrice = Math.round(Number(body.unitPrice));
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) return { ok: false, error: "invalid_unit_price" };
    return {
      ok: true,
      data: { label, description, lineType: "money", unitPrice, unit, termsJson: null },
    };
  }
  if (lineTypeRaw === "discount") {
    const pct = Math.round(Number(terms.discountPercent ?? body.unitPrice));
    if (!Number.isFinite(pct) || pct < 1 || pct > 100) return { ok: false, error: "invalid_discount" };
    return {
      ok: true,
      data: {
        label,
        description,
        lineType: "discount",
        unitPrice: 0,
        unit,
        termsJson: {
          discountPercent: pct,
          discountScope: terms.discountScope ?? (description || undefined),
          discountCapUsd: terms.discountCapUsd,
        },
      },
    };
  }
  if (lineTypeRaw === "in_kind_quota") {
    const qty = Math.round(Number(terms.quotaQuantity ?? 1));
    if (!Number.isFinite(qty) || qty < 1) return { ok: false, error: "invalid_quota" };
    return {
      ok: true,
      data: {
        label,
        description,
        lineType: "in_kind_quota",
        unitPrice: 0,
        unit,
        termsJson: {
          quotaQuantity: qty,
          periodLabel: terms.periodLabel ?? "mois",
          serviceLabel: terms.serviceLabel ?? label,
        },
      },
    };
  }
  if (lineTypeRaw === "in_kind_credit") {
    const cap = Math.round(Number(terms.creditAmountUsd ?? body.unitPrice));
    if (!Number.isFinite(cap) || cap <= 0) return { ok: false, error: "invalid_credit" };
    return {
      ok: true,
      data: {
        label,
        description,
        lineType: "in_kind_credit",
        unitPrice: 0,
        unit,
        termsJson: { creditAmountUsd: cap },
      },
    };
  }
  const articleBody = String(terms.articleBody ?? description).trim();
  if (!articleBody) return { ok: false, error: "missing_article_body" };
  return {
    ok: true,
    data: {
      label,
      description,
      lineType: "custom_article",
      unitPrice: 0,
      unit,
      termsJson: { articleBody },
    },
  };
}