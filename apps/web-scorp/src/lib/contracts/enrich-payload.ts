import { grilleMeta, lookupSectorGrade } from "@/lib/contracts/grille";
import {
  formatLegalCitation,
  loadLegalRefs,
  loadEmployerPreset,
  loadLabelPack,
  loadSectorPack,
  readBlock,
  type GrilleSector,
} from "@/lib/contracts/content-loader";
import { interpolateTemplate } from "@/lib/contracts/interpolate";
import {
  type CompensationModel,
  defaultParticipationClauseId,
  defaultWeeklyBaseAmount,
} from "@/lib/contracts/compensation-policies";
import { normalizeClauseParams, resolveClauseParams } from "@/lib/contracts/clause-registry";
import { formatSaIbanDisplay } from "@/lib/banking/sa-iban";
import type { ContractDocStatus, ContractPayload } from "@/lib/contracts/types";

const COMPENSATION_LABELS: Record<string, string> = {
  FIXED: "Forfait conventionné (≤ plafond barème)",
  BASE_PLUS_PARTICIPATION: "Base + intéressement (≤ plafond)",
  PARTICIPATION_ONLY_CAPPED: "Intéressement (plafond barème)",
};

const MAX_PLAFOND_NOTE =
  "Les montants du barème S·CORP sont des plafonds contractuels internes. Le salaire ne peut jamais dépasser 90 % du chiffre d'affaires rapporté par le salarié (Code IRS). L'employeur peut verser moins ; le variable dépend des résultats, dans la limite des plafonds légaux et contractuels.";

export function contractRefFromId(contractId: string): string {
  const tail = contractId.slice(-8).toUpperCase();
  const year = new Date().getFullYear();
  return `CDI-${year}-${tail}`;
}

function formatMoney(amount: number): string {
  return `${amount.toLocaleString("fr-FR")} $`;
}

function buildMissionsSummaryBullets(
  normalized: ContractPayload,
  sector: GrilleSector,
  vars: Record<string, unknown>,
): string {
  const pack = loadSectorPack(normalized.sector.packId);
  const blockId = sector.missionsBlockId ?? pack.missionsBlockId ?? "missions_generic";
  const raw = readBlock(blockId);
  const text = interpolateTemplate(raw, vars);
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => /^\d+\.\s/.test(l))
    .slice(0, 5)
    .map((l) => `- ${l.replace(/^\d+\.\s*/, "")}`)
    .join("\n");
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

export function resolveCompensationModel(payload: ContractPayload): CompensationModel {
  return payload.pay.compensationModel ?? "FIXED";
}

/** Rétrocompat : contrats FINAL sans champs M2 → FIXED, max = weeklyAmount. */
export function normalizeContractPay(payload: ContractPayload): ContractPayload {
  const model = resolveCompensationModel(payload);
  const max = payload.pay.weeklyMaxAmount ?? payload.pay.weeklyAmount ?? 0;
  const pay = {
    ...payload.pay,
    compensationModel: model,
    weeklyMaxAmount: max,
  };
  if (model === "FIXED" && !pay.salaryOverrideReason) {
    pay.weeklyAmount = max;
  } else if (model !== "FIXED") {
    pay.weeklyAmount = max;
  }
  return { ...payload, pay };
}

export function buildInitialOrgPay(
  sectorId: string,
  gradeId: string,
  policy: CompensationModel,
  paymentFrequency: string,
): ContractPayload["pay"] {
  const row = lookupSectorGrade(sectorId, gradeId);
  const max = row?.weeklyAmount ?? 0;
  const pay: ContractPayload["pay"] = {
    weeklyAmount: max,
    weeklyMaxAmount: max,
    paymentFrequency,
    compensationModel: policy,
    trialEnabled: false,
    trialWeeks: 2,
    trialWeeklyAmount: row?.trialWeeklyAmount ?? undefined,
  };
  if (policy === "BASE_PLUS_PARTICIPATION") {
    pay.weeklyBaseAmount = defaultWeeklyBaseAmount(max);
    pay.participationClauseId = defaultParticipationClauseId(sectorId);
  } else if (policy === "PARTICIPATION_ONLY_CAPPED") {
    pay.participationClauseId = defaultParticipationClauseId(sectorId);
  }
  return pay;
}

export function applyPayFromGrille(
  payload: ContractPayload,
  sectorId: string,
  gradeId: string,
): ContractPayload {
  const row = lookupSectorGrade(sectorId, gradeId);
  if (!row) return normalizeContractPay(payload);
  const next = normalizeContractPay({ ...payload, pay: { ...payload.pay } });
  const model = resolveCompensationModel(next);

  if (!next.pay.salaryOverrideReason) {
    next.pay.weeklyMaxAmount = row.weeklyAmount;
    next.pay.weeklyAmount = row.weeklyAmount;
    if (model === "BASE_PLUS_PARTICIPATION") {
      if (next.pay.weeklyBaseAmount === undefined) {
        next.pay.weeklyBaseAmount = defaultWeeklyBaseAmount(row.weeklyAmount);
      }
    }
    if (model === "PARTICIPATION_ONLY_CAPPED") {
      next.pay.weeklyBaseAmount = undefined;
    }
  }
  if (next.pay.trialEnabled && row.trialWeeklyAmount) {
    next.pay.trialWeeklyAmount = row.trialWeeklyAmount;
  }
  return next;
}

export function employerDisplayNameLine(tradeName: string | undefined, legalName: string | undefined): string {
  const trade = (tradeName ?? "").trim();
  const legal = (legalName ?? "").trim();
  if (!trade && !legal) return "";
  if (!trade) return legal;
  if (!legal) return trade;
  if (trade.localeCompare(legal, "fr", { sensitivity: "accent" }) === 0) return trade;
  return `${trade} · ${legal}`;
}

export function buildRenderVars(
  payload: ContractPayload,
  sector: GrilleSector,
  labelPackId: string,
  renderContext?: { contractId?: string; docStatus?: ContractDocStatus },
) {
  const normalized = normalizeClauseParams(normalizeContractPay(payload));
  const clauseVars = resolveClauseParams(normalized);
  const model = resolveCompensationModel(normalized);
  const labels = loadLabelPack(labelPackId);
  const gradeKey = normalized.contract.grade;
  const gradeLabel = labels[gradeKey]?.labelFr ?? normalized.contract.gradeLabelFr ?? gradeKey;
  const gradeLine = labels[gradeKey]?.contractRoleLine ?? normalized.contract.gradeLabelLine ?? "";
  const meta = grilleMeta();
  const legalCode = loadLegalRefs();
  const maxAmount = normalized.pay.weeklyMaxAmount ?? normalized.pay.weeklyAmount;
  const baseAmount = normalized.pay.weeklyBaseAmount;
  const overrideMention = normalized.pay.salaryOverrideReason
    ? `Montant convenu hors barème standard : ${normalized.pay.salaryOverrideReason}.`
    : "";

  const docStatus = renderContext?.docStatus ?? "DRAFT";
  const sheetBaseLine =
    model === "BASE_PLUS_PARTICIPATION" && baseAmount
      ? `Base forfaitaire : **${formatMoney(baseAmount)}** / sem.`
      : model === "PARTICIPATION_ONLY_CAPPED"
        ? "Sans base forfaitaire garantie."
        : "";
  const sheetTrialLine = normalized.pay.trialEnabled
    ? `Essai : ${normalized.pay.trialWeeks ?? 2} sem. à ${formatMoney(normalized.pay.trialWeeklyAmount ?? normalized.pay.weeklyAmount)}.`
    : "";
  const sheetPaySummaryLine =
    model === "FIXED"
      ? `Montant convenu : **${formatMoney(normalized.pay.weeklyAmount)}** / sem.`
      : model === "BASE_PLUS_PARTICIPATION"
        ? `Convention : base + variable, plafond **${formatMoney(maxAmount)}** / sem.`
        : `Variable selon résultats, plafond **${formatMoney(maxAmount)}** / sem.`;

  const ibanPersonalFormatted = formatSaIbanDisplay(normalized.employee.ibanPersonal);
  const ibanProFormatted = formatSaIbanDisplay(normalized.employer.ibanPro);
  const ibanPaymentLine = ibanPersonalFormatted
    ? `Paiement par virement bancaire sur l'IBAN du salarié : **${ibanPersonalFormatted}**.`
    : "Paiement par virement bancaire sur l'IBAN du salarié, à communiquer par écrit à l'employeur si absent de la fiche contractuelle.";
  const sheetIbanLine = ibanPersonalFormatted ? `IBAN salarié : **${ibanPersonalFormatted}**.` : "";

  const draftVars: Record<string, unknown> = {
    employer: normalized.employer,
    employee: normalized.employee,
    contract: {
      ...normalized.contract,
      gradeLabelFr: gradeLabel,
      gradeLabelLine: gradeLine,
      contractDateFormatted: formatDate(normalized.contract.contractDate),
      workplaceLine: "Établissement de l'employeur, Los Santos, État de San Andreas",
      reportingLine: `${normalized.employer.representativeName}, ${normalized.employer.representativeTitle}`,
    },
    pay: {
      ...normalized.pay,
      weeklyAmountFormatted: formatMoney(normalized.pay.weeklyAmount),
      paymentFrequencyLabel:
        normalized.pay.paymentFrequency === "hebdomadaire" ? "chaque semaine" : normalized.pay.paymentFrequency,
    },
    sector: { ...normalized.sector, labelFr: sector.labelFr },
    legal: {
      shortTitle: legalCode.shortTitle,
    },
    meta: { grilleVersion: meta.version },
  };
  const missionsSummaryBullets = buildMissionsSummaryBullets(normalized, sector, draftVars);

  return {
    employer: {
      ...normalized.employer,
      addressBlock: normalized.employer.addressBlock,
      ibanProFormatted,
      displayNameLine: employerDisplayNameLine(
        normalized.employer.tradeName,
        normalized.employer.legalName,
      ),
    },
    employee: normalized.employee,
    contract: {
      ...normalized.contract,
      gradeLabelFr: gradeLabel,
      gradeLabelLine: gradeLine,
      contractDateFormatted: formatDate(normalized.contract.contractDate),
      workplaceLine: "Établissement de l'employeur, Los Santos, État de San Andreas",
      reportingLine: `${normalized.employer.representativeName}, ${normalized.employer.representativeTitle}`,
      missionsSummaryBullets,
    },
    legal: {
      codeTitle: legalCode.codeTitle,
      shortTitle: legalCode.shortTitle,
      codeVersion: legalCode.version,
      codeEffectiveDate: legalCode.effectiveDate,
      citationWorkingConditions: formatLegalCitation("workingConditions"),
      citationEmployerDuties: formatLegalCitation("employerDuties"),
      citationEmployeeDuties: formatLegalCitation("employeeDuties"),
      citationAccessoryEmployment: formatLegalCitation("accessoryEmployment"),
      citationConfidentiality: formatLegalCitation("confidentiality"),
      citationConfidentialityExtended: formatLegalCitation("confidentialityExtended"),
      citationTrial: formatLegalCitation("trial"),
      citationTermination: formatLegalCitation("termination"),
      citationNoticePeriod: formatLegalCitation("noticePeriod"),
      citationDisciplinary: formatLegalCitation("disciplinary"),
      citationSeriousMisconduct: formatLegalCitation("seriousMisconduct"),
      citationSalaryCap: formatLegalCitation("salaryCapRevenue"),
      citationBonusCap: formatLegalCitation("bonusCapNetProfit"),
      citationBonusCapAlt: formatLegalCitation("bonusCapNetProfitAlt"),
      citationSettlementInventory: formatLegalCitation("settlementInventory"),
      citationSettlementBalance: formatLegalCitation("settlementBalance"),
      citationFinalSettlement: formatLegalCitation("finalSettlement"),
      citationSanctionsMajor: formatLegalCitation("sanctionsMajor"),
      citationNonSolicitation: formatLegalCitation("nonSolicitation"),
      citationIntellectualProperty: formatLegalCitation("intellectualProperty"),
    },
    pay: {
      ...normalized.pay,
      compensationModelLabel: COMPENSATION_LABELS[model] ?? model,
      weeklyAmountFormatted: formatMoney(normalized.pay.weeklyAmount),
      weeklyMaxAmountFormatted: formatMoney(maxAmount),
      weeklyBaseAmountFormatted: baseAmount ? formatMoney(baseAmount) : "",
      sheetBaseLine,
      sheetTrialLine,
      trialWeeklyAmountFormatted: normalized.pay.trialWeeklyAmount
        ? formatMoney(normalized.pay.trialWeeklyAmount)
        : "",
      paymentFrequencyLabel:
        normalized.pay.paymentFrequency === "hebdomadaire"
          ? "chaque semaine"
          : normalized.pay.paymentFrequency,
      maxPlafondNote: MAX_PLAFOND_NOTE,
      sheetPaySummaryLine,
      overrideMention,
      ibanPersonalFormatted,
      ibanProFormatted,
      ibanPaymentLine,
      sheetIbanLine,
    },
    firm: normalized.firm,
    sector: {
      ...normalized.sector,
      labelFr: sector.labelFr,
    },
    meta: {
      ...normalized.meta,
      grilleVersion: meta.version,
      grilleEffectiveDate: meta.effectiveDate,
      contractRef: renderContext?.contractId
        ? contractRefFromId(renderContext.contractId)
        : normalized.meta?.contractRef,
      docStatus,
      docStatusLabel: docStatus === "FINAL" ? "CERTIFIÉ" : "BROUILLON",
      cabinetAttribution: "S·CORP.",
    },
    clause: clauseVars,
  };
}

export function defaultScorpPayload(): ContractPayload {
  const preset = loadEmployerPreset("scorp");
  const sector = lookupSectorGrade(preset.defaultSectorId, "confirmed");
  const meta = grilleMeta();
  return {
    employer: {
      presetId: preset.id,
      legalName: preset.legalName,
      tradeName: preset.tradeName,
      addressBlock: preset.addressLines.join(", "),
      representativeName: preset.defaultRepresentativeName,
      representativeTitle: preset.representativeTitle,
      ibanPro: preset.ibanPro,
    },
    employee: {
      civility: "M.",
      fullName: "",
      phoneRp: "",
    },
    contract: {
      jobTitle: sector?.defaultJobTitle ?? "Collaborateur confirmé",
      contractDate: new Date().toISOString().slice(0, 10),
      grade: "confirmed",
      internalRulesVersion: preset.internalRulesVersion,
      vehicleEnabled: false,
    },
    pay: {
      weeklyAmount: sector?.weeklyAmount ?? 27000,
      weeklyMaxAmount: sector?.weeklyAmount ?? 27000,
      compensationModel: "FIXED",
      paymentFrequency: meta.paymentFrequency,
      trialEnabled: false,
      trialWeeks: 2,
      trialWeeklyAmount: sector?.trialWeeklyAmount ?? 22000,
    },
    firm: {
      signingLawyerName: preset.defaultSigningLawyerName,
    },
    sector: {
      packId: sector?.sector.packId ?? "justice_mairie_cabinet",
      labelFr: sector?.sector.labelFr ?? "Justice / Mairie (cabinet)",
      sectorId: preset.defaultSectorId,
    },
    clauses: ["confidentiality_strict"],
    meta: {
      grilleVersion: meta.version,
      grilleEffectiveDate: meta.effectiveDate,
      labelPackId: preset.labelPackId,
    },
  };
}

export function organizationToEmployerPayload(org: {
  id: string;
  legalName: string;
  displayName: string;
  addressRp: string;
  representativeName: string;
  defaultSectorId: string;
  ibanPro?: string | null;
  bankAccountHolder?: string | null;
}): ContractPayload["employer"] {
  return {
    organizationId: org.id,
    legalName: org.legalName,
    tradeName: org.displayName,
    addressBlock: org.addressRp.replace(/\n/g, ", "),
    representativeName: org.representativeName,
    representativeTitle: "Représentant légal",
    ibanPro: org.ibanPro ?? undefined,
    bankAccountHolder: org.bankAccountHolder ?? undefined,
  };
}