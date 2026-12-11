import { z } from "zod";

const nodeKind = z.enum(["person", "vehicle", "place", "group", "matter"]);

export const createLedgerEdgeBody = z.object({
  fromKind: nodeKind,
  fromId: z.string().min(1),
  toKind: nodeKind,
  toId: z.string().min(1),
  category: z.enum([
    "FAMILY",
    "ROMANTIC",
    "FRIENDLY",
    "PARTNER",
    "HIERARCHY",
    "CLIENT_DEFENSE",
    "MEMBERSHIP",
    "PROPERTY",
    "VEHICLE_USE",
    "LOCATION",
    "RIVALRY",
    "FINANCIAL",
    "OBSERVATION",
  ]),
  label: z.string().max(80).optional().nullable(),
  certainty: z.enum(["CONFIRMED", "RUMOR"]).optional(),
  alertLevel: z.enum(["NONE", "WATCH", "CRITICAL"]).optional(),
  observation: z.object({ note: z.string().min(1), date: z.string().optional() }).optional(),
});

export const patchLedgerEdgeBody = z.object({
  category: createLedgerEdgeBody.shape.category.optional(),
  label: z.string().max(80).optional().nullable(),
  certainty: z.enum(["CONFIRMED", "RUMOR"]).optional(),
  alertLevel: z.enum(["NONE", "WATCH", "CRITICAL"]).optional(),
  appendObservation: z.object({ note: z.string().min(1), date: z.string().optional() }).optional(),
});

export const patchNodeProfileBody = z.object({
  territoryColor: z.string().optional().nullable(),
  territoryEnabled: z.boolean().optional(),
  alertLevel: z.enum(["NONE", "WATCH", "CRITICAL"]).optional(),
  linkedClientRecordId: z.string().optional().nullable(),
  linkedOrganizationId: z.string().optional().nullable(),
  linkedMatterId: z.string().optional().nullable(),
});

const entityDraft = z.object({
  ref: z.enum(["existing", "new"]),
  kind: nodeKind,
  id: z.string().optional(),
  draftLabel: z.string().optional(),
}).refine((e) => e.ref === "new" || Boolean(e.id), { message: "id required for existing" });

export const quickParseCommitBody = z.object({
  clauses: z.array(
    z.object({
      subject: entityDraft,
      object: entityDraft,
      category: createLedgerEdgeBody.shape.category,
      label: z.string().optional(),
      certainty: z.enum(["CONFIRMED", "RUMOR"]).optional(),
    }),
  ),
});