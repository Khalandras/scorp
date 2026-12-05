import { auth, type ScorpSession } from "@/auth";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";
import { redirect } from "next/navigation";

export async function getSession() {
  return auth();
}

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  const scorpSession = session as typeof session & ScorpSession;
  if (scorpSession.isBanned) {
    redirect("/login?error=acces_refuse");
  }
  const user = await scorpDb.user.findUnique({
    where: { id: session.user.id },
    include: { profile: true },
  });
  if (!user) redirect("/login?error=session_invalid");
  return { session: scorpSession, user };
}

const roleRank: Record<SiteRole, number> = {
  VISITOR: 0,
  CLIENT: 1,
  ASSISTANT: 2,
  MANAGER: 3,
  CEO: 4,
};

export function hasMinRole(role: SiteRole, minimum: SiteRole): boolean {
  return roleRank[role] >= roleRank[minimum];
}

export async function requireMinRole(minimum: SiteRole) {
  const { session, user } = await requireUser();
  if (!hasMinRole(user.siteRole, minimum)) {
    redirect("/onboarding");
  }
  return { session, user };
}

export async function requireStaff() {
  const { session, user } = await requireUser();
  if (!user.khandralasModerator && !user.isCeo) {
    redirect("/portal");
  }
  return { session, user };
}

export async function requireLedger() {
  const { session, user } = await requireUser();
  if (!user.ledgerAccess) {
    redirect("/portal");
  }
  return { session, user };
}
