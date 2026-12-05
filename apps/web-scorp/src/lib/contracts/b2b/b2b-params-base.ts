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
    dureeMois: z.coerce.number(),
    remisePercent: z.coerce.number(),
    remisePlafondUsd: z.coerce.number(),
    packageTotal: z.coerce.number(),
    lineItemsBlock: z.string(),
    modules: modulesSchema,
  })
  .passthrough();

export type B2bParamsInput = z.infer<typeof b2bParamsInputSchema>;
export type B2bParams = B2bParamsInput;

export function mergeB2bParams(
  defaults: Record<string, unknown>,
  input: Record<string, unknown>,
): Record<string, unknown> {
  const mod = { ...(defaults.modules as Record<string, boolean> | undefined), ...(input.modules as object) };
  return { ...defaults, ...input, modules: mod };
}