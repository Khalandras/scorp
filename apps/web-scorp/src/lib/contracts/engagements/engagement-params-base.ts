import { brand } from "@/content/brand";
import { formatUsd } from "@/content/honoraires";
import { z } from "zod";

export const engagementLineItemSchema = z.object({
  id: z.string().min(1).max(80),
  label: z.string().min(1).max(300),
  amountUsd: z.number().int().min(0).max(50_000_000),
});

export type EngagementLineItem = z.infer<typeof engagementLineItemSchema>;

const isoDateRe = /^\d{4}-\d{2}-\d{2}$/;

export const engagementParamsInputSchema = z
  .object({
    contractDate: z.string().regex(isoDateRe).optional(),
    clientLegalName: z.string().max(200).optional(),
    clientRepresentativeName: z.string().max(120).optional(),
    clientRepresentativeTitle: z.string().max(200).optional(),
    cabinetLegalName: z.string().max(200).optional(),
    cabinetRepresentativeName: z.string().max(120).optional(),
    cabinetRepresentativeTitle: z.string().max(200).optional(),
    amountMandatStrategique: z.number().int().min(0).max(10_000_000).optional(),
    amountMediaTraining: z.number().int().min(0).max(10_000_000).optional(),
    amountCelluleCrise: z.number().int().min(0).max(10_000_000).optional(),
    amountDepassementHoraire: z.number().int().min(0).max(100_000).optional(),
    heuresInclusesCellule: z.number().int().min(0).max(10_000).optional(),
    echeancierAcomptePct: z.number().int().min(0).max(100).optional(),
    echeancierSoldeLabel: z.string().max(500).optional(),
    dureeMois: z.number().int().min(0).max(120).optional(),
    confidentialiteSurvieAnnees: z.number().int().min(1).max(50).optional(),
    packageTotalOverride: z.number().int().min(0).max(50_000_000).optional().nullable(),
    remiseUsd: z.number().int().min(0).max(50_000_000).optional(),
    missionObject: z.string().max(4000).optional(),
    palierId: z.number().int().min(1).max(4).optional(),
    retainerMensuelUsd: z.number().int().min(0).max(10_000_000).optional(),
    heuresInclusesMois: z.number().int().min(0).max(1000).optional(),
    lineItems: z.array(engagementLineItemSchema).max(40).optional(),
    modules: z.record(z.string(), z.boolean()).optional(),
    templateExtras: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export type EngagementParamsInput = z.infer<typeof engagementParamsInputSchema>;

export type EngagementParams = Record<string, unknown> & {
  contractDate: string;
  clientLegalName: string;
  clientRepresentativeName: string;
  clientRepresentativeTitle: string;
  cabinetLegalName: string;
  cabinetRepresentativeName: string;
  cabinetRepresentativeTitle: string;
  lineItems: EngagementLineItem[];
  modules: Record<string, boolean>;
};

export function todayIsoParis(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
}

export function mergeEngagementParams(
  defaults: Record<string, unknown>,
  input?: EngagementParamsInput | Record<string, unknown> | null,
): EngagementParams {
  const raw = { ...defaults, ...(input ?? {}) };
  const contractDate =
    typeof raw.contractDate === "string" && isoDateRe.test(raw.contractDate)
      ? raw.contractDate
      : todayIsoParis();
  return {
    ...raw,
    contractDate,
    clientLegalName: String(raw.clientLegalName ?? ""),
    clientRepresentativeName: String(raw.clientRepresentativeName ?? ""),
    clientRepresentativeTitle: String(raw.clientRepresentativeTitle ?? "Représentant habilité"),
    cabinetLegalName: String(raw.cabinetLegalName ?? brand.legalName),
    cabinetRepresentativeName: String(raw.cabinetRepresentativeName ?? "Zachary Sinclair"),
    cabinetRepresentativeTitle: String(raw.cabinetRepresentativeTitle ?? "Maître · Associé"),
    lineItems: Array.isArray(raw.lineItems) ? (raw.lineItems as EngagementLineItem[]) : [],
    modules:
      raw.modules && typeof raw.modules === "object" && !Array.isArray(raw.modules)
        ? (raw.modules as Record<string, boolean>)
        : {},
  };
}

function lineItemsSubtotal(params: EngagementParams): number {
  return params.lineItems.reduce((sum, row) => sum + row.amountUsd, 0);
}

export function packageTotalFromParams(params: EngagementParams): number {
  const override = params.packageTotalOverride;
  if (typeof override === "number") return override;

  const remise = Math.max(0, Number(params.remiseUsd ?? 0));

  if (typeof params.amountMandatStrategique === "number") {
    const a = Number(params.amountMandatStrategique ?? 0);
    const b = Number(params.amountMediaTraining ?? 0);
    const c = Number(params.amountCelluleCrise ?? 0);
    if (a + b + c > 0) return a + b + c;
  }

  if (typeof params.retainerMensuelUsd === "number" && params.retainerMensuelUsd > 0) {
    return params.retainerMensuelUsd;
  }

  return Math.max(0, lineItemsSubtotal(params) - remise);
}

export function buildLineItemsBlock(params: EngagementParams): string {
  if (!params.lineItems.length) return "";
  return params.lineItems
    .map((row) => `- ${row.label} : **${formatUsd(row.amountUsd)}**`)
    .join("\n\n");
}