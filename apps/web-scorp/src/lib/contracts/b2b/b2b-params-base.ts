import { z } from "zod";

const modulesSchema = z.record(z.string(), z.boolean()).default({});

export const b2bParamsInputSchema = z
  .object({
    contractDate: z.string(),
    partyALegalName: z.string(),
    partyARepresentativeName: z.string(),
    partyARepresentativeTitle: z.string(),
    partyBLegalName: z.string(),
    partyBRepresentativeName: z.string(),
    partyBRepresentativeTitle: z.string(),
    sectorLabel: z.string(),
    billingFrequencyLabel: z.string(),
    dureeMois: z.coerce.number().optional(),
    dureeSemaines: z.coerce.number().optional(),
    remisePercent: z.coerce.number(),
    remisePlafondUsd: z.coerce.number(),
    packageTotal: z.coerce.number(),
    lineItemsBlock: z.string(),
    modules: modulesSchema,
  })
  .passthrough();

export type B2bParamsInput = z.infer<typeof b2bParamsInputSchema>;
export type B2bParams = B2bParamsInput;

export function resolveB2bDureeSemaines(params: Record<string, unknown>): number {
  const w = params.dureeSemaines;
  if (typeof w === "number" && w >= 1) return w;
  const m = params.dureeMois;
  if (typeof m === "number" && m > 0) return Math.max(1, Math.round(m * 4.33));
  return 4;
}

export function mergeB2bParams(
  defaults: Record<string, unknown>,
  input: Record<string, unknown>,
): Record<string, unknown> {
  const mod = { ...(defaults.modules as Record<string, boolean> | undefined), ...(input.modules as object) };
  return { ...defaults, ...input, modules: mod };
}