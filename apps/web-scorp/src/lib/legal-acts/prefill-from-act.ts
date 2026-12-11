import { scorpDb } from "@khalandras/db-scorp";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";

/** Préremplit une déclaration depuis une chronologie du même dossier. */
export async function prefillDeclarationFromChronologie(
  chronologieActId: string,
  baseParams: ProcedureActParams,
): Promise<ProcedureActParams> {
  const source = await scorpDb.procedureAct.findUnique({ where: { id: chronologieActId } });
  if (!source || source.templateKey !== "chronologie_factuelle") return baseParams;

  const srcParams = source.paramsJson as ProcedureActParams;
  const params = mergeLegalActParams("declaration_client", baseParams);
  params.linkedChronologieActId = chronologieActId;
  if (srcParams.sequences?.length) {
    params.abuseFlags = { ...(params.abuseFlags ?? {}), night_pressure: true };
  }
  params.introNote =
    params.introNote ||
    "Déclaration établie en complément de la chronologie factuelle structurée jointe.";
  return params;
}