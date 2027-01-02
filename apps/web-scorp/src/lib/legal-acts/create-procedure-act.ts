import { getLegalActTemplate } from "@/lib/legal-acts/legal-act-registry";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";
import { prefillParamsFromMatter, prefillClientRecordIdFromMatter } from "@/lib/legal-acts/prefill-from-matter";
import { prefillDeclarationFromChronologie } from "@/lib/legal-acts/prefill-from-act";
import { assertMatterAccess } from "@/lib/matter-access";
import type { MatterAccessUser } from "@/lib/matter-access";
import { canAccessProcedureAct } from "@/lib/legal-acts/procedure-act-access";
import { defaultCorpusKey, resolveCorpusKey } from "@/lib/legal/legal-corpus-shared";
import { scorpDb } from "@khalandras/db-scorp";

export type CreateProcedureActInput = {
  templateKey?: string;
  matterId?: string | null;
  clientRecordId?: string | null;
  chronologieActId?: string;
  copyFromActId?: string;
  title?: string;
  recipientLabel?: string;
};

export async function createProcedureAct(user: MatterAccessUser, input: CreateProcedureActInput) {
  const copyFromId = input.copyFromActId?.trim();
  let templateKey = input.templateKey?.trim();
  let copyParams: Record<string, unknown> | null = null;
  let copyTitle: string | null = null;
  let copyCorpus = defaultCorpusKey();

  if (copyFromId) {
    const source = await scorpDb.procedureAct.findUnique({ where: { id: copyFromId } });
    if (!source || !(await canAccessProcedureAct(user, source))) {
      throw new Error("forbidden");
    }
    templateKey = templateKey || source.templateKey;
    copyParams = source.paramsJson as Record<string, unknown>;
    copyParams = { ...copyParams };
    delete copyParams.clientOrigin;
    delete copyParams.clientReturnNote;
    copyTitle = `${source.title} (copie)`;
    copyCorpus = source.legalCorpusKey;
  }

  if (!templateKey) {
    throw new Error("missing_template");
  }

  getLegalActTemplate(templateKey);

  let matterId = input.matterId?.trim() || null;
  let clientRecordId = input.clientRecordId?.trim() || null;
  let legalCorpusKey = defaultCorpusKey();

  if (matterId) {
    await assertMatterAccess(user, matterId);
    if (!clientRecordId) {
      clientRecordId = await prefillClientRecordIdFromMatter(matterId);
    }
    const matter = await scorpDb.matter.findUnique({
      where: { id: matterId },
      select: { legalCorpusKey: true },
    });
    legalCorpusKey = resolveCorpusKey({ matterCorpus: matter?.legalCorpusKey ?? null });
  }

  let params = matterId
    ? await prefillParamsFromMatter(templateKey, matterId)
    : mergeLegalActParams(templateKey, copyParams ?? {});

  if (copyParams && matterId) {
    params = mergeLegalActParams(templateKey, { ...params, ...copyParams });
  }

  if (input.chronologieActId && templateKey === "declaration_client") {
    params = await prefillDeclarationFromChronologie(input.chronologieActId, params);
  }

  if (copyFromId) {
    params.linkedChronologieActId = undefined;
    legalCorpusKey = resolveCorpusKey({ matterCorpus: copyCorpus });
  }

  const template = getLegalActTemplate(templateKey);
  const title = input.title?.trim() || copyTitle || template.title;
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