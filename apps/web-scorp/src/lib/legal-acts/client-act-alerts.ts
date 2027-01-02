import { SiteRole, scorpDb, type ProcedureAct } from "@khalandras/db-scorp";
import { isClientOriginAct } from "@/lib/legal-acts/client-act-state";
import { getLegalActTemplate } from "@/lib/legal-acts/legal-act-registry";
import { buildProcedureActListWhere } from "@/lib/legal-acts/procedure-act-list-where";
import { isStaffMatterUser, type MatterAccessUser } from "@/lib/matter-access";
import { createPortalNotification } from "@/lib/portal/notifications";

export const CLIENT_ACTS_HREF = "/portal/actes";
export const LEGAL_ACTS_HREF = "/portal/tools/legal-acts";
export const LEGAL_ACTS_REVIEW_HREF = `${LEGAL_ACTS_HREF}?status=review`;

const KINDS = { returned: "client_act_returned", published: "client_act_published" } as const;
export type ClientActAlertKind = keyof typeof KINDS;

export function clientActAlertTitle(kind: ClientActAlertKind, templateKey: string): string {
  const title = getLegalActTemplate(templateKey).title;
  return kind === "returned" ? `À corriger : ${title}` : `Validé par le cabinet : ${title}`;
}

function unreadWhere(userId: string) {
  return { userId, readAt: null, kind: { in: Object.values(KINDS) } };
}

/** L'alerte de l'acte a été vue, ou n'a plus lieu d'être. */
export async function clearClientActAlerts(userId: string, actId: string): Promise<void> {
  await scorpDb.portalNotification.updateMany({
    where: { ...unreadWhere(userId), href: `${CLIENT_ACTS_HREF}/${actId}` },
    data: { readAt: new Date() },
  });
}

/** Prévient le client auteur. Un échec ne doit pas annuler la décision déjà enregistrée. */
export async function notifyClientActAuthor(
  act: Pick<ProcedureAct, "id" | "templateKey" | "paramsJson" | "createdByUserId">,
  kind: ClientActAlertKind,
): Promise<void> {
  if (!isClientOriginAct(act)) return;
  try {
    await clearClientActAlerts(act.createdByUserId, act.id);
    await createPortalNotification({
      userId: act.createdByUserId,
      kind: KINDS[kind],
      title: clientActAlertTitle(kind, act.templateKey),
      href: `${CLIENT_ACTS_HREF}/${act.id}`,
    });
  } catch (e) {
    console.error("[legal-acts] alerte client non créée", act.id, e);
  }
}

/** Actes remis par des clients et visibles de ce membre du cabinet. */
export async function loadClientActReviewQueue(
  user: MatterAccessUser,
): Promise<{ count: number; latest: Date | null }> {
  if (!isStaffMatterUser(user)) return { count: 0, latest: null };
  const res = await scorpDb.procedureAct.aggregate({
    where: buildProcedureActListWhere(user, { status: "review" }),
    _count: true,
    _max: { clientContributeClosedAt: true },
  });
  return { count: res._count, latest: res._max.clientContributeClosedAt };
}

/** Réponses du cabinet que le client n'a pas encore ouvertes. */
export async function loadClientActNews(user: { id: string; siteRole: SiteRole }) {
  if (user.siteRole !== SiteRole.CLIENT) return [];
  return scorpDb.portalNotification.findMany({
    where: unreadWhere(user.id),
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, href: true },
    take: 40,
  });
}
