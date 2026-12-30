import { brand } from "@/content/brand";
import { formatUsd } from "@/content/honoraires";
import { z } from "zod";

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const engagementLineItemSchema = z.object({
  id: z.string().min(1).max(80),
  label: z.string().min(1).max(300),
  amountUsd: z.number().int().min(0).max(50_000_000),
});

export type EngagementLineItem = z.infer<typeof engagementLineItemSchema>;

export const inKindBenefitCategorySchema = z.enum([
  "hospitality_catering",
  "fleet_maintenance",
  "media_influence",
  "real_estate_access",
  "security_logistics",
  "tech_comms",
  "medical_discretion",
  "vip_nightlife_intel",
  "corporate_supplies",
  "custom_barter",
]);

export type InKindBenefitCategory = z.infer<typeof inKindBenefitCategorySchema>;

export const inKindBenefitSchema = z.object({
  id: z.string().min(1).max(80),
  category: inKindBenefitCategorySchema,
  title: z.string().min(1).max(300),
  quotaLabel: z.string().max(500),
  estimatedValueUsd: z.number().int().min(0).max(50_000_000),
  deductFromTotal: z.boolean(),
  fallbackPenaltyUsd: z.number().int().min(0).max(50_000_000),
  beneficiariesScope: z.string().max(500),
});

export type InKindBenefit = z.infer<typeof inKindBenefitSchema>;

export const billingCadenceSchema = z.enum([
  "ONE_TIME",
  "WEEKLY",
  "MONTHLY",
  "MILESTONE",
  "CUSTOM",
]);

export type BillingCadence = z.infer<typeof billingCadenceSchema>;

export const paymentScheduleInstallmentSchema = z.object({
  id: z.string().min(1).max(80),
  label: z.string().min(1).max(300),
  kind: z.enum(["percent", "fixed"]),
  value: z.number().min(0).max(50_000_000),
  dueRule: z.enum([
    "on_sign",
    "days_after_sign",
    "weekly",
    "monthly",
    "custom",
  ]),
  dueOffset: z.number().int().min(0).max(3650).optional(),
  dueWeekday: z.number().int().min(1).max(7).optional(),
  dueMonthDay: z.number().int().min(1).max(28).optional(),
  dueLabel: z.string().max(500).optional(),
});

export type PaymentScheduleInstallment = z.infer<typeof paymentScheduleInstallmentSchema>;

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
    latePaymentPercentPerDay: z.number().min(0).max(100).optional(),
    latePaymentGraceDays: z.number().int().min(0).max(365).optional(),
    heuresInclusesCellule: z.number().int().min(0).max(10_000).optional(),
    echeancierAcomptePct: z.number().int().min(0).max(100).optional(),
    echeancierSoldeLabel: z.string().max(500).optional(),
    dureeMois: z.number().int().min(0).max(120).optional(),
    dureeSemaines: z.number().int().min(1).max(52).optional(),
    confidentialiteSurvieAnnees: z.number().int().min(1).max(50).optional(),
    packageTotalOverride: z.number().int().min(0).max(50_000_000).optional().nullable(),
    remiseUsd: z.number().int().min(0).max(50_000_000).optional(),
    missionObject: z.string().max(4000).optional(),
    matterRef: z.string().max(200).optional(),
    palierId: z.number().int().min(1).max(4).optional(),
    retainerMensuelUsd: z.number().int().min(0).max(10_000_000).optional(),
    heuresInclusesMois: z.number().int().min(0).max(1000).optional(),
    billingCadence: billingCadenceSchema.optional(),
    paymentSchedule: z.array(paymentScheduleInstallmentSchema).max(24).optional(),
    clientSignatureFont: z.string().max(80).optional(),
    inKindBenefits: z.array(inKindBenefitSchema).max(20).optional(),
    proBono: z.boolean().optional(),
    lineItems: z.array(engagementLineItemSchema).max(40).optional(),
    modules: z.record(z.string(), z.boolean()).optional(),
    templateExtras: z.record(z.string(), z.unknown()).optional(),
    cabinetIban: z.string().max(32).optional(),
    clientIban: z.string().max(32).optional(),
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
  paymentSchedule: PaymentScheduleInstallment[];
  inKindBenefits: InKindBenefit[];
  /** HTML griffe cabinet (génération raster, non persisté). */
  cabinetSignatureHtml?: string;
  clientSignatureFont?: string;
  /** Police cabinet typographique (profil, non persisté). */
  cabinetSignatureFont?: string;
};

export function engagementSignatureFontFamilies(params: EngagementParams): {
  client: string;
  cabinet: string;
} {
  const client = String(params.clientSignatureFont ?? "Caveat").trim() || "Caveat";
  const cabinet = String(params.cabinetSignatureFont ?? client).trim() || client;
  return { client, cabinet };
}

export function todayIsoParis(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
}

export const PRO_BONO_LINE_ITEMS: EngagementLineItem[] = [
  { id: "pro_bono", label: "Mission pro bono · sans honoraires", amountUsd: 0 },
];

export function isEngagementProBono(params: EngagementParams | Record<string, unknown>): boolean {
  return params.proBono === true;
}

/** Zéro à la facturation ; garde modules et durée pour un mandat « Intégral » gracieux. */
export function applyProBonoFinancialDefaults(
  params: Record<string, unknown>,
): Record<string, unknown> {
  return {
    ...params,
    proBono: true,
    lineItems: PRO_BONO_LINE_ITEMS,
    packageTotalOverride: null,
    remiseUsd: 0,
    paymentSchedule: [],
    billingCadence: "ONE_TIME",
    echeancierAcomptePct: 0,
    echeancierSoldeLabel: "",
    latePaymentPercentPerDay: 0,
    latePaymentGraceDays: 0,
    inKindBenefits: [],
  };
}

/** Durée affichée au contrat ; fallback lecture seule depuis dureeMois legacy. */
export function resolveEngagementDureeSemaines(
  params: EngagementParams | Record<string, unknown>,
): number {
  const w = params.dureeSemaines;
  if (typeof w === "number" && w >= 1) return w;
  const m = params.dureeMois;
  if (typeof m === "number" && m > 0) return Math.max(1, Math.round(m * 4.33));
  return 4;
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
    matterRef: String(raw.matterRef ?? ""),
    lineItems: Array.isArray(raw.lineItems) ? (raw.lineItems as EngagementLineItem[]) : [],
    paymentSchedule: Array.isArray(raw.paymentSchedule)
      ? (raw.paymentSchedule as PaymentScheduleInstallment[])
      : [],
    inKindBenefits: Array.isArray(raw.inKindBenefits)
      ? (raw.inKindBenefits as InKindBenefit[])
      : [],
    modules:
      raw.modules && typeof raw.modules === "object" && !Array.isArray(raw.modules)
        ? (raw.modules as Record<string, boolean>)
        : {},
    proBono: raw.proBono === true,
  };
}

function lineItemsSubtotal(params: EngagementParams): number {
  return params.lineItems.reduce((sum, row) => sum + row.amountUsd, 0);
}

export function inKindDeductedTotal(params: EngagementParams): number {
  return params.inKindBenefits
    .filter((row) => row.deductFromTotal)
    .reduce((sum, row) => sum + row.estimatedValueUsd, 0);
}

/** Total brut avant déduction des contreparties en nature. */
export function grossPackageTotalFromParams(params: EngagementParams): number {
  return packageTotalFromParams(params);
}

export function packageTotalFromParams(params: EngagementParams): number {
  if (isEngagementProBono(params)) return 0;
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

export function netFinancialTotalFromParams(params: EngagementParams): number {
  return Math.max(0, grossPackageTotalFromParams(params) - inKindDeductedTotal(params));
}

export function buildLineItemsBlock(params: EngagementParams): string {
  if (isEngagementProBono(params)) {
    return (
      "Le Cabinet assure les prestations décrites aux présentes **sans rémunération financière** " +
      "(mission **pro bono**). Aucun honoraire, forfait ni échéancier pécuniaire n'est dû au titre " +
      "de ce mandat, sauf acte hors périmètre expressément accepté par écrit entre les parties."
    );
  }
  if (!params.lineItems.length) return "";
  const rows = params.lineItems
    .map(
      (row) =>
        `<li><span class="line-items-block__label">${escapeHtmlText(row.label)}</span>` +
        `<span class="line-items-block__amount">${escapeHtmlText(formatUsd(row.amountUsd))}</span></li>`,
    )
    .join("");
  return `<ul class="line-items-block">${rows}</ul>`;
}

const BILLING_CADENCE_LABELS: Record<BillingCadence, string> = {
  ONE_TIME: "Paiement unique",
  WEEKLY: "Facturation hebdomadaire",
  MONTHLY: "Facturation mensuelle",
  MILESTONE: "Paiement par jalons",
  CUSTOM: "Selon échéancier convenu",
};

export function billingCadenceLabelFr(
  cadence: BillingCadence | string | undefined,
): string {
  if (cadence && cadence in BILLING_CADENCE_LABELS) {
    return BILLING_CADENCE_LABELS[cadence as BillingCadence];
  }
  return BILLING_CADENCE_LABELS.ONE_TIME;
}

function dueRuleLabel(row: PaymentScheduleInstallment): string {
  switch (row.dueRule) {
    case "on_sign":
      return "À la signature";
    case "days_after_sign":
      return row.dueOffset != null
        ? `J+${row.dueOffset} après signature`
        : "Après signature";
    case "weekly": {
      const days = ["", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
      const d = row.dueWeekday != null ? days[row.dueWeekday] : "semaine";
      return `Chaque ${d}`;
    }
    case "monthly":
      return row.dueMonthDay != null
        ? `Le ${row.dueMonthDay} de chaque mois`
        : "Chaque mois";
    case "custom":
      return row.dueLabel?.trim() || "Date convenue";
    default:
      return "";
  }
}

export function isRedundantWeeklyPaymentSchedule(
  schedule: PaymentScheduleInstallment[],
  billingCadence: string | undefined,
): boolean {
  if (billingCadence !== "WEEKLY" || schedule.length !== 1) return false;
  const row = schedule[0];
  return (
    row.kind === "percent" &&
    row.value === 100 &&
    row.dueRule === "weekly"
  );
}

export function buildPaymentScheduleBlock(
  params: EngagementParams,
  grossTotal: number,
): string {
  if (!params.paymentSchedule.length) return "";
  const rows = params.paymentSchedule.map((row) => {
    const amountLabel =
      row.kind === "percent"
        ? `${row.value} % (${formatUsd(Math.round((grossTotal * row.value) / 100))})`
        : formatUsd(Math.round(row.value));
    return `<tr><td>${escapeHtmlText(row.label)}</td><td>${escapeHtmlText(amountLabel)}</td><td>${escapeHtmlText(dueRuleLabel(row))}</td></tr>`;
  });
  return `<table class="pay-schedule"><thead><tr><th>Tranche</th><th>Montant</th><th>Échéance</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

const IN_KIND_CATEGORY_LABELS: Record<InKindBenefitCategory, string> = {
  hospitality_catering: "Restauration et salon privé",
  fleet_maintenance: "Entretien flotte et véhicules",
  media_influence: "Encarts presse et droit de regard",
  real_estate_access: "Locaux sécurisés et priorité foncière",
  security_logistics: "Escorte et fret sécurisé",
  tech_comms: "Terminaux chiffrés et cyber",
  medical_discretion: "Soins prioritaires",
  vip_nightlife_intel: "Accès VIP et renseignement",
  corporate_supplies: "Approvisionnement et carburant",
  custom_barter: "Sur mesure",
};

export function inKindCategoryLabelFr(category: InKindBenefitCategory): string {
  return IN_KIND_CATEGORY_LABELS[category] ?? category;
}

export function buildInKindBenefitsBlock(params: EngagementParams): string {
  if (!params.inKindBenefits.length) return "";
  return params.inKindBenefits
    .map((row) => {
      const cat = inKindCategoryLabelFr(row.category);
      const deduct = row.deductFromTotal ? " (déduit du solde financier)" : "";
      const valPart =
        row.estimatedValueUsd > 0
          ? ` Valorisation **${formatUsd(row.estimatedValueUsd)}**${deduct}.`
          : deduct
            ? ` (déduit du solde financier, sans valorisation comptable).`
            : "";
      const penPart =
        row.fallbackPenaltyUsd > 0
          ? ` Pénalité de substitution : **${formatUsd(row.fallbackPenaltyUsd)}**.`
          : "";
      return `- **${row.title}** (${cat}) : ${row.quotaLabel}.${valPart}${penPart} Bénéficiaires : ${row.beneficiariesScope}.`;
    })
    .join("\n\n");
}

export function paymentSchedulePercentSum(params: EngagementParams): number {
  return params.paymentSchedule
    .filter((r) => r.kind === "percent")
    .reduce((s, r) => s + r.value, 0);
}