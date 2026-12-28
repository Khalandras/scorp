import { gradeRequiresManagerFinalization } from "@/lib/contracts/cabinet-executive-grade";
import { lookupSectorGrade } from "@/lib/contracts/grille";
import type { ContractPayload, ValidateOptions } from "@/lib/contracts/types";
import { validateClauseParams } from "@/lib/contracts/clause-registry";
import { parseSaIbanInput } from "@/lib/banking/sa-iban";
import { normalizeContractPay, resolveCompensationModel } from "@/lib/contracts/enrich-payload";

const MANAGER_PLUS = new Set(["MANAGER", "CEO"]);

export type ValidationError = { field: string; message: string };

function effectiveWeeklyMax(payload: ContractPayload): number | undefined {
  const normalized = normalizeContractPay(payload);
  const max = normalized.pay.weeklyMaxAmount ?? normalized.pay.weeklyAmount;
  return max > 0 ? max : undefined;
}

export function validateContractPayload(
  payload: Partial<ContractPayload>,
  options: ValidateOptions,
): ValidationError[] {
  const errors: ValidationError[] = [];
  const push = (field: string, message: string) => errors.push({ field, message });

  if (!payload.employer?.legalName) push("employer.legalName", "Employeur requis");
  if (!payload.employer?.representativeName) {
    push("employer.representativeName", "Représentant employeur requis");
  }
  if (!payload.employee?.fullName?.trim()) push("employee.fullName", "Nom du salarié requis");
  if (!payload.employee?.civility) push("employee.civility", "Civilité requise");
  const phone = payload.employee?.phoneRp?.trim() ?? "";
  const phoneOk = /^\d{3}-\d{4}$/.test(phone) || /^\d{7,}$/.test(phone.replace(/\D/g, ""));
  if (!payload.contract?.jobTitle?.trim()) push("contract.jobTitle", "Intitulé du poste requis");
  if (!payload.contract?.grade) push("contract.grade", "Grade requis");
  if (!payload.firm?.signingLawyerName) push("firm.signingLawyerName", "Avocat certificateur requis");

  const lookup = lookupSectorGrade(options.sectorId, options.grade);
  if (!lookup) {
    push("contract.grade", "Grade inconnu pour ce secteur");
  }

  if (options.mode === "final") {
    if (!phone) push("employee.phoneRp", "Téléphone professionnel requis (ex. 555-7364)");
    else if (!phoneOk) push("employee.phoneRp", "Format téléphone invalide (ex. 555-7364)");
    if (!payload.contract?.contractDate) push("contract.contractDate", "Date du contrat requise");
    if (!payload.contract?.internalRulesVersion) {
      push("contract.internalRulesVersion", "Version des RI requise");
    }
    if (!payload.sector?.packId) push("sector.packId", "Pack secteur requis");
    const empIban = parseSaIbanInput(payload.employer?.ibanPro);
    if (empIban.error) push("employer.ibanPro", empIban.error);
    const salIban = parseSaIbanInput(payload.employee?.ibanPersonal);
    if (salIban.error) push("employee.ibanPersonal", salIban.error);
    const model = resolveCompensationModel(payload as ContractPayload);
    if (options.employerKind === "PRESET" && model !== "FIXED") {
      push("pay.compensationModel", "Le cabinet impose une rémunération fixe");
    }

    const weeklyMax = effectiveWeeklyMax(payload as ContractPayload);
    if (!weeklyMax) {
      push("pay.weeklyMaxAmount", "Plafond barème / rémunération requise");
    }
    if (!payload.pay?.paymentFrequency) push("pay.paymentFrequency", "Fréquence de paiement requise");

  if (model === "BASE_PLUS_PARTICIPATION") {
      const base = payload.pay?.weeklyBaseAmount;
      if (base === undefined || base <= 0) {
        push("pay.weeklyBaseAmount", "Base forfaitaire requise");
      } else if (weeklyMax !== undefined && base > weeklyMax) {
        push("pay.weeklyBaseAmount", "La base ne peut pas dépasser le plafond barème");
      }
    }

    if (model === "PARTICIPATION_ONLY_CAPPED") {
      const base = payload.pay?.weeklyBaseAmount;
      if (base !== undefined && base > 0) {
        push("pay.weeklyBaseAmount", "Pas de base forfaitaire pour ce modèle");
      }
    }

    if (model !== "FIXED") {
      const clauseId = payload.pay?.participationClauseId;
      if (!clauseId) {
        push("pay.participationClauseId", "Clause de participation requise");
      } else if (!(payload.clauses ?? []).includes(clauseId)) {
        push(
          "clauses",
          "Le modèle de rémunération exige une clause de participation : choisissez-en une ou passez en forfait fixe.",
        );
      }
    }

    const expected = lookup?.weeklyAmount;
    const actual = weeklyMax;
    const override = payload.pay?.salaryOverrideReason?.trim();
    if (expected !== undefined && actual !== undefined && actual !== expected) {
      if (!override) {
        push("pay.salaryOverrideReason", "Motif requis si le plafond diffère du barème");
      } else if (!MANAGER_PLUS.has(options.actorRole)) {
        push("pay.weeklyMaxAmount", "Validation manager requise pour un plafond hors barème");
      } else if (!payload.pay?.salaryOverrideConfirmed) {
        push("pay.salaryOverrideConfirmed", "Confirmez l'override salaire");
      }
    }

    if (
      gradeRequiresManagerFinalization(options.sectorId, options.grade) &&
      !MANAGER_PLUS.has(options.actorRole)
    ) {
      push("contract.grade", "Finalisation réservée à la direction (grades exécutifs)");
    }

    if (payload.pay?.trialEnabled) {
      if (!payload.pay.trialWeeks || payload.pay.trialWeeks < 1) {
        push("pay.trialWeeks", "Durée d'essai requise");
      }
      if (!payload.pay.trialWeeklyAmount || payload.pay.trialWeeklyAmount < 1) {
        push("pay.trialWeeklyAmount", "Salaire d'essai requis");
      }
    }

  }

  const clauseErrors = validateClauseParams(payload as ContractPayload);
  for (const err of clauseErrors) {
    push(`clauseParams.${err.clauseId}.${err.field}`, err.message);
  }

  return errors;
}