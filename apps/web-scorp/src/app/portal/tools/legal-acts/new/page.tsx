import { createProcedureAct } from "@/lib/legal-acts/create-procedure-act";
import { requireUser, hasMinRole } from "@/lib/session";
import { SiteRole } from "@khalandras/db-scorp";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { notFound, redirect } from "next/navigation";

export default async function NewLegalActPage({
  searchParams,
}: {
  searchParams: Promise<{ templateKey?: string; matterId?: string; clientRecordId?: string; chronologieActId?: string }>;
}) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT) && !user.khandralasModerator && !user.isCeo) {
    notFound();
  }

  const sp = await searchParams;
  const templateKey = sp.templateKey?.trim();
  if (!templateKey) redirect("/portal/tools/legal-acts");

  try {
    const act = await createProcedureAct(user, {
      templateKey,
      matterId: sp.matterId?.trim() || null,
      clientRecordId: sp.clientRecordId?.trim() || null,
      chronologieActId: sp.chronologieActId?.trim(),
    });
    redirect(`/portal/tools/legal-acts/${act.id}`);
  } catch (err) {
    if (isRedirectError(err)) throw err;
    redirect("/portal/tools/legal-acts?error=create_failed");
  }
}