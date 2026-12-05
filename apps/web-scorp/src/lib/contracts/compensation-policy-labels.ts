export const COMPENSATION_POLICY_LABELS: Record<string, string> = {
  FIXED: "Salaire fixe",
  BASE_PLUS_PARTICIPATION: "Base + participation",
  PARTICIPATION_ONLY_CAPPED: "Participation plafonnée",
};

export const COMPENSATION_POLICY_OPTIONS = [
  { value: "FIXED" as const, label: COMPENSATION_POLICY_LABELS.FIXED! },
  { value: "BASE_PLUS_PARTICIPATION" as const, label: COMPENSATION_POLICY_LABELS.BASE_PLUS_PARTICIPATION! },
  { value: "PARTICIPATION_ONLY_CAPPED" as const, label: COMPENSATION_POLICY_LABELS.PARTICIPATION_ONLY_CAPPED! },
];