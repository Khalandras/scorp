import { CommisActBillingStatus } from "@khalandras/db-scorp";
import { z } from "zod";

const billingStatus = z.nativeEnum(CommisActBillingStatus);

export const createCommisPresenceSchema = z
  .object({
    startedAt: z.string().datetime({ offset: true }).or(z.string().min(10)).optional(),
    endedAt: z.string().datetime({ offset: true }).optional().nullable(),
    location: z.string().max(500).optional(),
    unitOrAgency: z.string().max(200).optional().nullable(),
    agentPresent: z.string().max(200).optional().nullable(),
    actComparution: z.boolean().optional(),
    lawyerUserId: z.string().min(1).optional(),
    primaryPresenceId: z.string().min(1).optional(),
    notes: z.string().max(4000).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (!data.primaryPresenceId && !data.startedAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "startedAt_required",
        path: ["startedAt"],
      });
    }
  });

export const patchCommisPresenceSchema = z
  .object({
    startedAt: z.string().datetime({ offset: true }).or(z.string().min(10)).optional(),
    endedAt: z.string().datetime({ offset: true }).optional().nullable(),
    location: z.string().min(1).max(500).optional(),
    unitOrAgency: z.string().max(200).optional().nullable(),
    agentPresent: z.string().max(200).optional().nullable(),
    actComparution: z.boolean().optional(),
    pleaStatus: billingStatus.optional(),
    trialStatus: billingStatus.optional(),
    notes: z.string().max(4000).optional().nullable(),
    lawyerUserId: z.string().min(1).optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: "empty patch" });

export const commisBordereauPdfSchema = z.object({
  weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const weekIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const baremeAmount = z.number().int().min(0).max(10_000_000).optional();

export const commisBordereauExportSchema = z
  .object({
    weekStart: weekIso.optional(),
    weekFrom: weekIso.optional(),
    weekTo: weekIso.optional(),
    anonymized: z.boolean().optional(),
    baremeComparution: baremeAmount,
    baremePlea: baremeAmount,
    baremeProces: baremeAmount,
  })
  .refine((b) => Boolean(b.weekStart || (b.weekFrom && b.weekTo)), {
    message: "week_range_required",
  });