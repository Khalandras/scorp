import { z } from "zod";
import { getClientEditableKeys } from "@/lib/legal-acts/legal-act-client-scope";

const sequenceEntrySchema = z.object({
  time: z.string().optional(),
  place: z.string().optional(),
  fact: z.string().optional(),
  tag: z.string().optional(),
});

const sequenceSchema = z.object({
  label: z.string(),
  entries: z.array(sequenceEntrySchema).optional(),
});

const witnessSchema = z.object({
  name: z.string().optional(),
  role: z.string().optional(),
});

const numberedRequestSchema = z.object({
  text: z.string().optional(),
});

const grievanceSchema = z.object({
  enabled: z.boolean().optional(),
  text: z.string().optional(),
});

const valueSchemas: Record<string, z.ZodTypeAny> = {
  introNote: z.string().max(20000),
  timeCertification: z.enum(["exact", "approx"]),
  coPresentNote: z.string().max(20000),
  witnessName: z.string().max(200),
  witnessLink: z.string().max(200),
  witnessNarrative: z.string().max(20000),
  factsSummary: z.string().max(20000),
  amountDue: z.string().max(120),
  initialDueDate: z.string().max(32),
  clientSignatoryName: z.string().max(200),
  clientSignatureFont: z.string().max(80),
  denyAllFacts: z.boolean(),
  recognizedFacts: z.string().max(20000),
  denials: z.array(z.string().max(2000)),
  abuseFlags: z.record(z.string(), z.boolean()),
  numberedRequests: z.array(numberedRequestSchema),
  sequences: z.array(sequenceSchema),
  witnesses: z.array(witnessSchema),
  attachmentKinds: z.record(z.string(), z.boolean()),
  attachmentFree: z.string().max(2000),
  grievances: z.array(grievanceSchema),
};

export function buildClientContributeBodySchema(templateKey: string) {
  const keys = getClientEditableKeys(templateKey);
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const key of keys) {
    const base = valueSchemas[key];
    if (base) shape[key] = base.optional();
    else shape[key] = z.unknown().optional();
  }
  if (Object.keys(shape).length === 0) {
    return z.object({}).strict();
  }
  return z.object(shape).strict();
}

export function parseClientContributeBody(
  templateKey: string,
  body: unknown,
): Record<string, unknown> {
  const schema = buildClientContributeBodySchema(templateKey);
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new Error("client_contribute_invalid_body");
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(parsed.data)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}