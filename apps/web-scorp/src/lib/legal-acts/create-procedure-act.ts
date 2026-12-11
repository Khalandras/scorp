import { getLegalActTemplate } from "@/lib/legal-acts/legal-act-registry";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";
import { prefillParamsFromMatter, prefillClientRecordIdFromMatter } from "@/lib/legal-acts/prefill-from-matter";
import { prefillDeclarationFromChronologie } from "@/lib/legal-acts/prefill-from-act";
import { assertMatterAccess } from "@/lib/matter-access";
import type { MatterAccessUser } from "@/lib/matter-access";
import { scorpDb } from "@khalandras/db-scorp";

export type CreateProcedureActInput = {
  templateKey?: string;
  matterId?: string | null;
  clientRecordId?: string | null;
  chronologieActId?: string;
  title?: string;
  recipientLabel?: string;
};

export async function createProcedureAct(user: MatterAccessUser, input: CreateProcedureActInput) {
  const templateKey = input.templateKey?.trim();
  if (!templateKey) {
    throw new Error("missing_template");
  }

  getLegalActTemplate(templateKey);

  let matterId = input.matterId?.trim() || null;
  let clientRecordId = input.clientRecordId?.trim() || null;
  let legalCorpusKey = "seven-wl-thomas";

  if (matterId) {
    await assertMatterAccess(user, matterId);
    if (!clientRecordId) {
      clientRecordId = await prefillClientRecordIdFromMatter(matterId);
    }
    const matter = await scorpDb.matter.findUnique({
      where: { id: matterId },
      select: { legalCorpusKey: true },
    });
    if (matter?.legalCorpusKey) legalCorpusKey = matter.legalCorpusKey;
  }

  let params = matterId
    ? await prefillParamsFromMatter(templateKey, matterId)
    : mergeLegalActParams(templateKey, {});

  if (input.chronologieActId && templateKey === "declaration_client") {
    params = await prefillDeclarationFromChronologie(input.chronologieActId, params);
  }

  const template = getLegalActTemplate(templateKey);
  const title = input.title?.trim() || template.title;
  const recipientLabel = input.recipientLabel?.trim() || null;

  return scorpDb.procedureAct.create({
    data: {
      templateKey,
      title,
      recipientLabel,
      matterId,
      clientRecordId,
      legalCorpusKey,
      paramsJson: params as object,
      createdByUserId: user.id,
      updatedByUserId: user.id,
    },
  });
}