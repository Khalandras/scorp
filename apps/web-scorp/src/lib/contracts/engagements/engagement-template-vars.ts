import { formatSaIbanDisplay } from "@/lib/banking/sa-iban";
import { formatUsd } from "@/content/honoraires";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";
import {
  billingCadenceLabelFr,
  buildInKindBenefitsBlock,
  buildLineItemsBlock,
  buildPaymentScheduleBlock,
  isRedundantWeeklyPaymentSchedule,
  grossPackageTotalFromParams,
  inKindDeductedTotal,
  isEngagementProBono,
  netFinancialTotalFromParams,
  packageTotalFromParams,
  resolveEngagementDureeSemaines,
} from "@/lib/contracts/engagements/engagement-params-base";

export function engagementTemplateVars(
  params: EngagementParams,
  documentTitle: string,
): { vars: Record<string, string>; modules: Record<string, boolean> } {
  const contractDateFr = params.contractDate.split("-").reverse().join("/");
  const gross = grossPackageTotalFromParams(params);
  const net = netFinancialTotalFromParams(params);
  const inKindDed = inKindDeductedTotal(params);
  const lineItemsBlock = buildLineItemsBlock(params);
  const remise = Math.max(0, Number(params.remiseUsd ?? 0));
  const subtotal = params.lineItems.reduce((sum, row) => sum + row.amountUsd, 0);
  const packageTotalBreakdown =
    remise > 0 && typeof params.packageTotalOverride !== "number"
      ? `Base ${formatUsd(subtotal)} moins remise ${formatUsd(remise)}`
      : "";

  const hasPaymentSchedule = params.paymentSchedule.length > 0;
  const billingCadence = params.billingCadence as string | undefined;

  const modules: Record<string, boolean> = { ...params.modules };
  const proBono = isEngagementProBono(params);
  modules.proBono = proBono;
  modules.missionObject = Boolean(params.missionObject && String(params.missionObject).trim());
  modules.matterRef = Boolean(params.matterRef && String(params.matterRef).trim());
  modules.echeancier =
    !hasPaymentSchedule &&
    (typeof params.echeancierAcomptePct === "number" || Boolean(params.echeancierSoldeLabel));
  modules.paymentSchedule =
    hasPaymentSchedule &&
    !isRedundantWeeklyPaymentSchedule(params.paymentSchedule, billingCadence);
  modules.billingCadence = Boolean(billingCadence && billingCadence !== "ONE_TIME") || hasPaymentSchedule;
  modules.depassement = Number(params.amountDepassementHoraire ?? 0) > 0;
  modules.latePayment = Number(params.latePaymentPercentPerDay ?? 0) > 0;
  modules.retainer = Number(params.retainerMensuelUsd ?? 0) > 0;
  modules.remiseBlock = remise > 0;
  modules.packageTotalBreakdown = Boolean(packageTotalBreakdown);
  modules.inKind = !proBono && params.inKindBenefits.length > 0;
  modules.inKindNet = !proBono && inKindDed > 0;

  if (proBono) {
    modules.billingCadence = false;
    modules.paymentSchedule = false;
    modules.echeancier = false;
    modules.depassement = false;
    modules.latePayment = false;
    modules.retainer = false;
    modules.remiseBlock = false;
    modules.packageTotalBreakdown = false;
  }

  const paymentScheduleBlock = buildPaymentScheduleBlock(params, gross);
  const inKindCompensationBlock = buildInKindBenefitsBlock(params);

  const cabinetIbanFormatted = formatSaIbanDisplay(String(params.cabinetIban ?? ""));
  const clientIbanFormatted = formatSaIbanDisplay(String(params.clientIban ?? ""));
  const cabinetPaymentLine = cabinetIbanFormatted
    ? `Règlement par virement bancaire sur l'IBAN du Cabinet : **${cabinetIbanFormatted}**.`
    : "Règlement par virement bancaire sur l'IBAN du Cabinet, communiqué sur demande écrite.";

  const vars: Record<string, string> = {
    documentTitle,
    clientLegalName: String(params.clientLegalName),
    cabinetLegalName: String(params.cabinetLegalName),
    contractDate: contractDateFr,
    packageTotal: formatUsd(net > 0 && inKindDed > 0 ? net : gross),
    grossPackageTotal: formatUsd(gross),
    netFinancialTotal: formatUsd(net),
    remiseUsd: formatUsd(remise),
    lineItemsBlock: lineItemsBlock || "Honoraires selon postes convenus entre les parties.",
    packageTotalBreakdown,
    paymentScheduleBlock,
    inKindCompensationBlock,
    billingCadenceLabel: billingCadenceLabelFr(billingCadence),
    confidentialiteSurvieAnnees: String(params.confidentialiteSurvieAnnees ?? 10),
    dureeSemaines: String(resolveEngagementDureeSemaines(params)),
    dureeMois: String(params.dureeMois ?? 12),
    echeancierAcomptePct: String(params.echeancierAcomptePct ?? 50),
    echeancierSoldeLabel: String(params.echeancierSoldeLabel ?? ""),
    amountDepassementHoraire: formatUsd(Number(params.amountDepassementHoraire ?? 0)),
    amountMandatStrategique: formatUsd(Number(params.amountMandatStrategique ?? 0)),
    amountMediaTraining: formatUsd(Number(params.amountMediaTraining ?? 0)),
    amountCelluleCrise: formatUsd(Number(params.amountCelluleCrise ?? 0)),
    heuresInclusesCellule: String(params.heuresInclusesCellule ?? 0),
    missionObject: String(params.missionObject ?? ""),
    matterRef: String(params.matterRef ?? ""),
    retainerMensuelUsd: formatUsd(Number(params.retainerMensuelUsd ?? 0)),
    heuresInclusesMois: String(params.heuresInclusesMois ?? 0),
    latePaymentPercentPerDay: String(params.latePaymentPercentPerDay ?? 0),
    latePaymentGraceDays: String(params.latePaymentGraceDays ?? 0),
    cabinetIbanFormatted,
    clientIbanFormatted,
    cabinetPaymentLine,
  };

  modules.bankTransfer = !proBono && Boolean(cabinetIbanFormatted);

  return { vars, modules };
}