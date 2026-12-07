import type { B2bCustomArticle } from "@/lib/b2b/b2b-line-types";

export const B2B_QUICK_CLAUSE_TEMPLATES: Omit<B2bCustomArticle, "sortOrder">[] = [
  {
    id: "b2b-clause-nda",
    title: "Confidentialité et non-divulgation bilatérale",
    body:
      "Chaque partie s'engage à traiter comme strictement confidentielles les informations commerciales, techniques et juridiques échangées dans le cadre du présent accord. " +
      "Aucune divulgation à des tiers sans accord écrit préalable, sauf obligation légale ou ordre d'une autorité compétente de l'État de San Andreas.",
  },
  {
    id: "b2b-clause-termination",
    title: "Résiliation anticipée et pénalités de rupture",
    body:
      "En cas de manquement grave non réparé dans un délai de quinze (15) jours ouvrés suivant notification écrite, la partie lésée pourra résilier le contrat de plein droit. " +
      "Les sommes dues au titre des prestations réalisées restent exigibles ; les pénalités convenues au calendrier annexe peuvent s'appliquer sans préjudice des dommages-intérêts.",
  },
  {
    id: "b2b-clause-jurisdiction",
    title: "Attribution de juridiction et arbitrage S· CORP. (San Andreas)",
    body:
      "Les parties attribuent compétence aux tribunaux de l'État de San Andreas pour tout litige relatif à l'exécution ou l'interprétation du présent accord. " +
      "À défaut de règlement amiable sous trente (30) jours, le différend pourra être soumis à l'arbitrage du cabinet S· CORP., selon son règlement interne alors en vigueur.",
  },
];

export function mergeQuickClause(
  existing: B2bCustomArticle[],
  templateId: string,
): B2bCustomArticle[] {
  const tpl = B2B_QUICK_CLAUSE_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl || existing.some((a) => a.id === templateId)) return existing;
  return [...existing, { ...tpl, sortOrder: existing.length }];
}