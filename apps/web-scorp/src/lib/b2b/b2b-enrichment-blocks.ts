import type { B2bCustomArticle } from "@/lib/b2b/b2b-line-types";
import { defaultLineType, type B2bOfferingDirection } from "@/lib/b2b/b2b-line-types";
import type { SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";
import type { InterOrgActivationMode, InterOrgCabinetVisaPolicy } from "@khalandras/db-scorp";

function directionLabel(d: B2bOfferingDirection | undefined, partyA: string, partyB: string): string {
  if (d === "b_to_a") return `${partyB} → ${partyA}`;
  return `${partyA} → ${partyB}`;
}

export function formatB2bEnrichmentBlocks(input: {
  lines: SelectedOfferingLine[];
  articles: B2bCustomArticle[];
  partyALegalName: string;
  partyBLegalName: string;
  activationMode?: InterOrgActivationMode;
  cabinetVisaPolicy?: InterOrgCabinetVisaPolicy;
  coPresentNote?: string;
  activatedAt?: Date | null;
}): Record<string, string> {
  const partyA = input.partyALegalName || "Partie A";
  const partyB = input.partyBLegalName || "Partie B";

  const moneyLines: string[] = [];
  const inKindLines: string[] = [];
  const discountLines: string[] = [];

  for (const line of input.lines) {
    const lt = defaultLineType(line);
    const dir = directionLabel(line.direction as B2bOfferingDirection | undefined, partyA, partyB);
    const label = line.label?.trim() || "Prestation";
    if (lt === "money") {
      const qty = line.quantity ?? 1;
      const sub = line.unitPrice * qty;
      const desc = line.description?.trim();
      moneyLines.push(
        desc
          ? `- **${label}** (${desc}) · ${dir} : ${line.unitPrice} USD × ${qty} = **${sub} USD**`
          : `- **${label}** · ${dir} : ${line.unitPrice} USD × ${qty} = **${sub} USD**`,
      );
    } else if (lt === "in_kind_quota") {
      const qty = Number(line.quotaQuantity ?? line.quantity ?? 1);
      const period = String(line.periodLabel ?? "période convenue").trim();
      const svc = String(line.serviceLabel ?? label).trim();
      inKindLines.push(
        `- **${svc}** · ${dir} : **${qty}** prestation(s) gratuite(s) par ${period}.`,
      );
    } else if (lt === "in_kind_credit") {
      const cap = Number(line.creditAmountUsd ?? line.unitPrice ?? 0);
      inKindLines.push(
        `- **${label}** · ${dir} : crédit de services jusqu'à **${cap.toLocaleString("fr-FR")} USD** (${line.description?.trim() || "prestations éligibles"}).`,
      );
    } else if (lt === "discount") {
      const pct = Number(line.discountPercent ?? line.unitPrice ?? 0);
      const cap = Number(line.discountCapUsd ?? 0);
      const scope = String(line.discountScope ?? line.description ?? "prestations éligibles").trim();
      discountLines.push(
        cap > 0
          ? `- **${label}** · ${dir} : remise **${pct} %** sur ${scope}, plafond **${cap.toLocaleString("fr-FR")} USD** / période.`
          : `- **${label}** · ${dir} : remise **${pct} %** sur ${scope}.`,
      );
    } else if (lt === "custom_article") {
      const body = String(line.articleBody ?? line.description ?? "").trim();
      if (body) inKindLines.push(`- **${label}** (${dir}) : ${body}`);
    }
  }

  const sortedArticles = [...input.articles].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const customArticlesBlock =
    sortedArticles.length === 0
      ? ""
      : sortedArticles.map((a) => `### ${a.title.trim()}\n\n${a.body.trim()}`).join("\n\n");

  const inKindBlock = inKindLines.length ? inKindLines.join("\n") : "";
  const discountsBlock = discountLines.length ? discountLines.join("\n") : "";
  const lineItemsBlock =
    moneyLines.length > 0 ? moneyLines.join("\n") : "_Prestations monétaires selon accord des parties._";

  const cabinetVisaRequired = input.cabinetVisaPolicy === "REQUIRED_BEFORE_ACTIVE";
  const coPresent =
    input.activationMode === "CO_PRESENT_ATTEST" || input.activationMode === "CO_PRESENT_DUAL";
  let coPresentBlock = "";
  if (coPresent) {
    const note = input.coPresentNote?.trim();
    const when = input.activatedAt
      ? input.activatedAt.toLocaleDateString("fr-FR")
      : "à la date d'activation";
    coPresentBlock = note
      ? `Convention conclue en présence des représentants des deux structures, le ${when}. ${note}`
      : `Convention conclue en présence des représentants des deux structures, le ${when}.`;
  }

  return {
    lineItemsBlock,
    inKindBlock,
    discountsBlock,
    customArticlesBlock,
    coPresentBlock,
    cabinetVisaRequired: cabinetVisaRequired ? "1" : "",
    cabinetVisaOptionalNote:
      input.cabinetVisaPolicy === "OPTIONAL_AFTER"
        ? "Les parties peuvent demander un visa de cohérence au cabinet Scorpion après activation."
        : input.cabinetVisaPolicy === "NONE"
          ? "Exécution sur attestation des signataires, sans visa préalable du cabinet Scorpion."
          : "",
  };
}