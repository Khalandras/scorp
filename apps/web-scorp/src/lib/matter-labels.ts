import type { AssignmentRole, MatterOrigin, MatterStatus } from "@khalandras/db-scorp";

export const matterOriginLabel: Record<MatterOrigin, string> = {
  COMMIS_OFFICE: "Commis d'office",
  RETAINER: "Client de confiance",
  REFERRAL: "Recommandation",
  INTERNAL: "Interne",
  OTHER: "Autre",
};

export const matterStatusLabel: Record<MatterStatus, string> = {
  OPEN: "Ouvert",
  SUSPENDED: "En suspens",
  CLOSED: "Clôturé",
};

export const assignmentRoleLabel: Record<AssignmentRole, string> = {
  LEAD: "En charge",
  ASSOCIATE: "Associé",
  REVIEWER: "Relecteur",
};
