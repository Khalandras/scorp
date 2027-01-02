import { z } from "zod";
import { CLIENT_SELF_TEMPLATES } from "@/lib/legal-acts/client-act-state";
import { buildClientContributeBodySchema } from "@/lib/legal-acts/legal-act-client-contribute-schemas";
import { getClientEditableKeys } from "@/lib/legal-acts/legal-act-client-scope";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";

const MAX_BODY_CHARS = 100_000;
const DEMEURE = "mise_en_demeure_civile";

const DEMEURE_SHAPE = {
  recipientLabel: z.string().max(300).optional(),
  civilMode: z.enum(["paiement", "execution_contrat", "restitution", "cessation_trouble"]).optional(),
  ultimateDeadline: z.enum(["24h", "48h", "72h", "7d"]).optional(),
};

export function isClientSelfTemplate(templateKey: string): boolean {
  return CLIENT_SELF_TEMPLATES.includes(templateKey);
}

/** Seuls champs qu'un client peut lire ou modifier sur son propre acte. */
export function getClientSelfKeys(templateKey: string): string[] {
  if (!isClientSelfTemplate(templateKey)) return [];
  const extra = templateKey === DEMEURE ? Object.keys(DEMEURE_SHAPE) : [];
  return [...new Set(["clientDisplayName", ...extra, ...getClientEditableKeys(templateKey)])];
}

export function pickClientSelfParams(
  templateKey: string,
  params: Record<string, unknown>,
): ProcedureActParams {
  const out: Record<string, unknown> = {};
  for (const key of getClientSelfKeys(templateKey)) {
    if (params[key] !== undefined) out[key] = params[key];
  }
  return out;
}

export function parseClientSelfPatch(templateKey: string, body: unknown): Record<string, unknown> {
  if (!isClientSelfTemplate(templateKey)) throw new Error("client_act_template_forbidden");
  const schema = buildClientContributeBodySchema(templateKey)
    .extend({
      clientDisplayName: z.string().max(200).optional(),
      ...(templateKey === DEMEURE ? DEMEURE_SHAPE : {}),
    })
    .strict();
  const parsed = schema.safeParse(body);
  if (!parsed.success || JSON.stringify(parsed.data).length > MAX_BODY_CHARS) {
    throw new Error("client_act_invalid_body");
  }
  return Object.fromEntries(Object.entries(parsed.data).filter(([, v]) => v !== undefined));
}
