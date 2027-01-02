import { AssignmentRole, scorpDb } from "@khalandras/db-scorp";
import { resolveCorpusKey } from "@/lib/legal/legal-corpus-shared";
import { defaultParamsForTemplate } from "@/lib/legal-acts/legal-act-params";
import { hasFreeSender } from "@/lib/legal-acts/legal-act-sender";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";

export async function prefillParamsFromMatter(
  templateKey: string,
  matterId: string,
): Promise<ProcedureActParams> {
  const matter = await scorpDb.matter.findUnique({
    where: { id: matterId },
    include: {
      clientRecord: true,
      assignments: { include: { user: { include: { profile: true } } } },
      charges: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!matter) return defaultParamsForTemplate(templateKey);

  const lead = matter.assignments.find((a) => a.role === AssignmentRole.LEAD);
  const attorneyName =
    lead?.user.profile?.displayName ?? lead?.user.discordUsername ?? "Cabinet S·CORP.";

  const today = new Date().toISOString().slice(0, 10);
  const params = defaultParamsForTemplate(templateKey);
  params.actDate = today;
  params.matterNumber = matter.number;
  params.matterTitle = matter.title;
  const clientName = matter.clientRecord?.displayName ?? "Client";
  params.clientDisplayName = clientName;
  if (matter.clientRecord && hasFreeSender(templateKey)) params.senderMode = "represente";
  if (!String(params.clientSignatoryName ?? "").trim()) {
    params.clientSignatoryName = clientName;
  }
  params.attorneyName = attorneyName;
  params.legalCorpusKey = resolveCorpusKey({ matterCorpus: matter.legalCorpusKey });

  if (templateKey === "declaration_client" && matter.charges.length > 0) {
    params.denials = matter.charges.map((c) => `Je dénie le chef : ${c.label}`);
  }

  if (templateKey === "memoire_defense") {
    params.chargeDiscussions = matter.charges.map((c) => ({
      charge: c.label,
      position: "contestation",
      argument: "",
    }));
  }

  return params;
}

export async function prefillClientRecordIdFromMatter(matterId: string): Promise<string | null> {
  const matter = await scorpDb.matter.findUnique({
    where: { id: matterId },
    select: { clientRecordId: true, legalCorpusKey: true },
  });
  return matter?.clientRecordId ?? null;
}