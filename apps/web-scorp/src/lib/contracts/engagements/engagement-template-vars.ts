import { formatUsd } from "@/content/honoraires";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";
import {
  buildLineItemsBlock,
  packageTotalFromParams,
} from "@/lib/contracts/engagements/engagement-params-base";

export function engagementTemplateVars(
  params: EngagementParams,
  documentTitle: string,
): { vars: Record<string, string>; modules: Record<string, boolean> } {
  const contractDateFr = params.contractDate.split("-").reverse().join("/");
  const total = packageTotalFromParams(params);
  const lineItemsBlock = buildLineItemsBlock(params);
  const remise = Math.max(0, Number(params.remiseUsd ?? 0));
  const subtotal = params.lineItems.reduce((sum, row) => sum + row.amountUsd, 0);
  const packageTotalBreakdown =
    remise > 0 && typeof params.packageTotalOverride !== "number"
      ? `Base ${formatUsd(subtotal)} moins remise ${formatUsd(remise)}`
      : "";

  const modules: Record<string, boolean> = { ...params.modules };
  modules.missionObject = Boolean(params.missionObject && String(params.missionObject).trim());
  modules.echeancier =
    typeof params.echeancierAcomptePct === "number" || Boolean(params.echeancierSoldeLabel);
  modules.depassement = Number(params.amountDepassementHoraire ?? 0) > 0;
  modules.retainer = Number(params.retainerMensuelUsd ?? 0) > 0;
  modules.remiseBlock = remise > 0;
  modules.packageTotalBreakdown = Boolean(packageTotalBreakdown);

  const vars: Record<string, string> = {
    documentTitle,
    clientLegalName: String(params.clientLegalName),
    cabinetLegalName: String(params.cabinetLegalName),
    contractDate: contractDateFr,
    packageTotal: formatUsd(total),
    remiseUsd: formatUsd(remise),
    lineItemsBlock: lineItemsBlock || "Honoraires selon postes convenus entre les parties.",
    packageTotalBreakdown,
    confidentialiteSurvieAnnees: String(params.confidentialiteSurvieAnnees ?? 10),
    dureeMois: String(params.dureeMois ?? 12),
    echeancierAcomptePct: String(params.echeancierAcomptePct ?? 50),
    echeancierSoldeLabel: String(params.echeancierSoldeLabel ?? ""),
    amountDepassementHoraire: formatUsd(Number(params.amountDepassementHoraire ?? 0)),
    amountMandatStrategique: formatUsd(Number(params.amountMandatStrategique ?? 0)),
    amountMediaTraining: formatUsd(Number(params.amountMediaTraining ?? 0)),
    amountCelluleCrise: formatUsd(Number(params.amountCelluleCrise ?? 0)),
    heuresInclusesCellule: String(params.heuresInclusesCellule ?? 0),
    missionObject: String(params.missionObject ?? ""),
    retainerMensuelUsd: formatUsd(Number(params.retainerMensuelUsd ?? 0)),
    heuresInclusesMois: String(params.heuresInclusesMois ?? 0),
  };

  return { vars, modules };
}