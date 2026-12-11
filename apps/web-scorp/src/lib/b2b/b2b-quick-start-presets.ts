import type { B2bCustomArticle } from "@/lib/b2b/b2b-line-types";
import type { SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";
import { ensureScorpArbitrationArticle } from "@/lib/b2b/b2b-scorp-arbitration-clause";
import { mergeQuickClause } from "@/lib/b2b/b2b-standard-clauses";

export type B2bQuickStartPresetId = "fleet" | "supply" | "security" | "sponsoring";

export type B2bQuickStartPreset = {
  id: B2bQuickStartPresetId;
  label: string;
  sectorId: string;
  selectedOfferings: SelectedOfferingLine[];
  customArticles: B2bCustomArticle[];
};

function line(
  partial: Omit<SelectedOfferingLine, "kind" | "id"> & { id?: string },
): SelectedOfferingLine {
  return {
    kind: "ad_hoc",
    id: partial.id ?? `qs-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    label: partial.label,
    unitPrice: partial.unitPrice,
    quantity: partial.quantity ?? 1,
    lineType: partial.lineType ?? "money",
    description: partial.description,
    discountPercent: partial.discountPercent,
    quotaQuantity: partial.quotaQuantity,
    periodLabel: partial.periodLabel,
    serviceLabel: partial.serviceLabel,
    articleBody: partial.articleBody,
  };
}

export const B2B_QUICK_START_PRESETS: B2bQuickStartPreset[] = [
  {
    id: "fleet",
    label: "Flotte & Entretien",
    sectorId: "garage",
    selectedOfferings: [
      line({
        label: "Remise entretien courant",
        unitPrice: 0,
        lineType: "discount",
        discountPercent: 15,
        description: "pièces et main-d'œuvre hors grosses réparations",
      }),
      line({
        label: "Dépannage prioritaire",
        unitPrice: 0,
        lineType: "in_kind_quota",
        quotaQuantity: 2,
        periodLabel: "trimestre",
        serviceLabel: "Interventions dépannage prioritaire",
      }),
    ],
    customArticles: ensureScorpArbitrationArticle([]),
  },
  {
    id: "supply",
    label: "Approvisionnement & Restauration",
    sectorId: "restaurant",
    selectedOfferings: [
      line({
        label: "Livraisons régulières",
        unitPrice: 1200,
        description: "approvisionnement sec et frais selon bon de commande",
      }),
      line({
        label: "Tarifs préférentiels carte membre",
        unitPrice: 0,
        lineType: "discount",
        discountPercent: 10,
        description: "consommation sur site ou retrait",
      }),
    ],
    customArticles: ensureScorpArbitrationArticle([]),
  },
  {
    id: "security",
    label: "Sécurité, Escorte & Protection",
    sectorId: "security",
    selectedOfferings: [
      line({
        label: "Mise à disposition agents",
        unitPrice: 850,
        description: "agent qualifié, facturation à la vacation de 4 h",
      }),
      line({
        label: "Coordination terrain",
        unitPrice: 0,
        lineType: "custom_article",
        articleBody:
          "Chaque partie demeure responsable des ordres donnés à son personnel sur le terrain. Coordination via point de contact désigné dans le présent accord.",
      }),
    ],
    customArticles: ensureScorpArbitrationArticle(
      mergeQuickClause([], "b2b-clause-nda").map((a, i) => ({ ...a, sortOrder: i })),
    ),
  },
  {
    id: "sponsoring",
    label: "Sponsoring, Presse & Événementiel",
    sectorId: "restaurant",
    selectedOfferings: [
      line({
        label: "Pack visibilité média",
        unitPrice: 2500,
        description: "mentions, logo et relais sur supports convenus",
      }),
      line({
        label: "Contreparties événementielles",
        unitPrice: 0,
        lineType: "in_kind_quota",
        quotaQuantity: 4,
        periodLabel: "an",
        serviceLabel: "Invitations VIP événements partenaires",
      }),
    ],
    customArticles: ensureScorpArbitrationArticle([]),
  },
];

export function getB2bQuickStartPreset(id: B2bQuickStartPresetId): B2bQuickStartPreset | undefined {
  return B2B_QUICK_START_PRESETS.find((p) => p.id === id);
}