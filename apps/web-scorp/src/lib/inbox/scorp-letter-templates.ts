export type LetterTemplateId =
  | "relance_echeance"
  | "proposition_mandat"
  | "renouvellement"
  | "cellule_crise";

export type LetterTemplateContext = {
  structure?: string;
  displayName?: string;
};

export const SCORP_LETTER_TEMPLATES: {
  id: LetterTemplateId;
  label: string;
  body: string;
}[] = [
  {
    id: "relance_echeance",
    label: "Relance d'échéance financière",
    body: `Madame, Monsieur,

Nous revenons vers {structure} concernant l'échéance d'honoraires en cours au titre de votre mandat S·CORP.

Merci de nous confirmer la date de règlement ou de nous signaler tout élément bloquant afin que nous puissions ajuster le planning.

Cordialement,
Cabinet S·CORP.`,
  },
  {
    id: "proposition_mandat",
    label: "Proposition de Mandat-Cadre S·CORP.",
    body: `Madame, Monsieur,

Suite à nos échanges, le cabinet S·CORP a le plaisir de vous transmettre une proposition de mandat-cadre adaptée aux besoins de {structure}.

Nous restons à votre disposition pour une présentation synthétique des modalités, du calendrier et des contreparties éventuelles.

Bien cordialement,
Cabinet S·CORP.`,
  },
  {
    id: "renouvellement",
    label: "Renouvellement de partenariat et bilan",
    body: `Madame, Monsieur,

Le partenariat entre S·CORP et {structure} arrive prochainement à échéance.

Nous proposons un point bilan des missions réalisées et une mise à jour des termes pour la période suivante, en conservant la continuité de votre interlocuteur dédié.

Cordialement,
Cabinet S·CORP.`,
  },
  {
    id: "cellule_crise",
    label: "Activation Cellule de Crise / Liaison DOJ",
    body: `Madame, Monsieur,

Conformément à nos accords, S·CORP se tient prêt à activer la cellule de crise et les canaux de liaison institutionnels pour {structure}.

Merci de confirmer le niveau d'alerte souhaité et la fenêtre de disponibilité de vos décideurs.

Sincères salutations,
Cabinet S·CORP.`,
  },
];

export function applyLetterTemplate(id: LetterTemplateId, ctx: LetterTemplateContext): string {
  const tpl = SCORP_LETTER_TEMPLATES.find((t) => t.id === id);
  if (!tpl) return "";
  const name = ctx.structure ?? ctx.displayName ?? "votre structure";
  return tpl.body.replaceAll("{structure}", name).replaceAll("{displayName}", name);
}