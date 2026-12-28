import type { CompensationModel } from "@/lib/contracts/compensation-policies";

export type ContractPayload = {
  employer: {
    presetId?: string;
    organizationId?: string;
    legalName: string;
    tradeName?: string;
    addressBlock: string;
    representativeName: string;
    representativeTitle: string;
    ibanPro?: string;
    bankAccountHolder?: string;
  };
  employee: {
    civility: string;
    fullName: string;
    phoneRp?: string;
    birthDate?: string;
    ibanPersonal?: string;
  };
  contract: {
    jobTitle: string;
    contractDate: string;
    grade: string;
    internalRulesVersion: string;
    vehicleEnabled?: boolean;
    gradeLabelFr?: string;
    gradeLabelLine?: string;
  };
  pay: {
    weeklyAmount: number;
    paymentFrequency: string;
    compensationModel?: CompensationModel;
    weeklyMaxAmount?: number;
    weeklyBaseAmount?: number;
    participationClauseId?: string;
    trialEnabled?: boolean;
    trialWeeks?: number;
    trialWeeklyAmount?: number;
    salaryOverrideReason?: string;
    salaryOverrideConfirmed?: boolean;
  };
  firm: {
    signingLawyerName: string;
  };
  sector: {
    packId: string;
    labelFr: string;
    sectorId: string;
  };
  clauses: string[];
  clauseParams?: Record<string, Record<string, unknown>>;
  meta?: {
    grilleVersion?: string;
    grilleEffectiveDate?: string;
    labelPackId?: string;
    contractRef?: string;
    docStatus?: string;
    docStatusLabel?: string;
    reopenHistory?: { at: string; userId: string }[];
    signatureFonts?: { employer: string; employee: string };
  };
};

export type ContractDocStatus = "DRAFT" | "FINAL";

export type ValidationMode = "draft" | "final";

export type ValidateOptions = {
  mode: ValidationMode;
  actorRole: string;
  employerKind: "PRESET" | "ORGANIZATION";
  sectorId: string;
  grade: string;
};