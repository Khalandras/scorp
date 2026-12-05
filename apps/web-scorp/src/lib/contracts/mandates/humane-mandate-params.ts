import { formatUsd } from "@/content/honoraires";
import { getTemplate, resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";
import {
  packageTotalFromParams,
  todayIsoParis,
  type EngagementParams,
} from "@/lib/contracts/engagements/engagement-params-base";
import { z } from "zod";

export const HUMANE_MANDATE_DEFAULTS = getTemplate("humane_labs").defaultParams as {
  clientLegalName: string;
  clientRepresentativeName: string;
  clientRepresentativeTitle: string;
  amountMandatStrategique: number;
  amountMediaTraining: number;
  amountCelluleCrise: number;
  amountDepassementHoraire: number;
  heuresInclusesCellule: number;
  echeancierAcomptePct: number;
  echeancierSoldeLabel: string;
  dureeMois: number;
  confidentialiteSurvieAnnees: number;
};

const isoDateRe = /^\d{4}-\d{2}-\d{2}$/;

export const humaneMandateParamsSchema = z.object({
  contractDate: z.string().regex(isoDateRe).optional(),
  clientLegalName: z.string().min(1).max(200).optional(),
  clientRepresentativeName: z.string().min(1).max(120).optional(),
  clientRepresentativeTitle: z.string().min(1).max(200).optional(),
  cabinetLegalName: z.string().min(1).max(200).optional(),
  cabinetRepresentativeName: z.string().min(1).max(120).optional(),
  cabinetRepresentativeTitle: z.string().min(1).max(200).optional(),
  amountMandatStrategique: z.number().int().min(0).max(10_000_000).optional(),
  amountMediaTraining: z.number().int().min(0).max(10_000_000).optional(),
  amountCelluleCrise: z.number().int().min(0).max(10_000_000).optional(),
  amountDepassementHoraire: z.number().int().min(0).max(100_000).optional(),
  heuresInclusesCellule: z.number().int().min(0).max(10_000).optional(),
  echeancierAcomptePct: z.number().int().min(0).max(100).optional(),
  echeancierSoldeLabel: z.string().min(1).max(500).optional(),
  dureeMois: z.number().int().min(1).max(120).optional(),
  confidentialiteSurvieAnnees: z.number().int().min(1).max(50).optional(),
  packageTotalOverride: z.number().int().min(0).max(50_000_000).optional().nullable(),
});

export type HumaneMandateParamsInput = z.infer<typeof humaneMandateParamsSchema>;

export type HumaneMandateParams = {
  contractDate: string;
  clientLegalName: string;
  clientRepresentativeName: string;
  clientRepresentativeTitle: string;
  cabinetLegalName: string;
  cabinetRepresentativeName: string;
  cabinetRepresentativeTitle: string;
  amountMandatStrategique: number;
  amountMediaTraining: number;
  amountCelluleCrise: number;
  amountDepassementHoraire: number;
  heuresInclusesCellule: number;
  echeancierAcomptePct: number;
  echeancierSoldeLabel: string;
  dureeMois: number;
  confidentialiteSurvieAnnees: number;
  packageTotalOverride: number | null;
};

export { todayIsoParis } from "@/lib/contracts/engagements/engagement-params-base";

export function resolveHumaneMandateParams(input?: HumaneMandateParamsInput | null): HumaneMandateParams {
  const p = resolveEngagementParams("humane_labs", input ?? {});
  return humaneParamsFromEngagement(p);
}

function humaneParamsFromEngagement(p: EngagementParams): HumaneMandateParams {
  return {
    contractDate: p.contractDate,
    clientLegalName: String(p.clientLegalName),
    clientRepresentativeName: String(p.clientRepresentativeName),
    clientRepresentativeTitle: String(p.clientRepresentativeTitle),
    cabinetLegalName: String(p.cabinetLegalName),
    cabinetRepresentativeName: String(p.cabinetRepresentativeName),
    cabinetRepresentativeTitle: String(p.cabinetRepresentativeTitle),
    amountMandatStrategique: Number(p.amountMandatStrategique ?? 0),
    amountMediaTraining: Number(p.amountMediaTraining ?? 0),
    amountCelluleCrise: Number(p.amountCelluleCrise ?? 0),
    amountDepassementHoraire: Number(p.amountDepassementHoraire ?? 0),
    heuresInclusesCellule: Number(p.heuresInclusesCellule ?? 0),
    echeancierAcomptePct: Number(p.echeancierAcomptePct ?? 50),
    echeancierSoldeLabel: String(p.echeancierSoldeLabel ?? ""),
    dureeMois: Number(p.dureeMois ?? 12),
    confidentialiteSurvieAnnees: Number(p.confidentialiteSurvieAnnees ?? 10),
    packageTotalOverride:
      p.packageTotalOverride === undefined || p.packageTotalOverride === null
        ? null
        : Number(p.packageTotalOverride),
  };
}

export function packageTotal(params: HumaneMandateParams): number {
  return packageTotalFromParams(params as unknown as EngagementParams);
}

export function humaneMandateTemplateVars(params: HumaneMandateParams): Record<string, string> {
  const contractDateFr = params.contractDate.split("-").reverse().join("/");
  return {
    clientLegalName: params.clientLegalName,
    cabinetLegalName: params.cabinetLegalName,
    amountMandatStrategique: formatUsd(params.amountMandatStrategique),
    amountMediaTraining: formatUsd(params.amountMediaTraining),
    amountCelluleCrise: formatUsd(params.amountCelluleCrise),
    amountDepassementHoraire: formatUsd(params.amountDepassementHoraire),
    heuresInclusesCellule: String(params.heuresInclusesCellule),
    packageTotal: formatUsd(packageTotal(params)),
    echeancierAcomptePct: String(params.echeancierAcomptePct),
    echeancierSoldeLabel: params.echeancierSoldeLabel,
    dureeMois: String(params.dureeMois),
    confidentialiteSurvieAnnees: String(params.confidentialiteSurvieAnnees),
    contractDate: contractDateFr,
  };
}