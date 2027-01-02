import { facadePortalNotifications } from "@/content/facade";
import { loadAdminNavCounts } from "@/lib/admin/load-admin-nav-counts";
import {
  CLIENT_ACTS_HREF,
  LEGAL_ACTS_HREF,
  LEGAL_ACTS_REVIEW_HREF,
  loadClientActNews,
  loadClientActReviewQueue,
} from "@/lib/legal-acts/client-act-alerts";
import { isStaffMatterUser, matterListWhere, type MatterAccessUser } from "@/lib/matter-access";
import { hasMinRole } from "@/lib/session";
import type { PortalNavBadges } from "@/lib/portal/portal-nav-badges";
import type { User } from "@khalandras/db-scorp";
import { MatterStatus, SiteRole, scorpDb } from "@khalandras/db-scorp";

export type PortalNotificationItem = {
  id: string;
  label: string;
  href?: string;
  count?: number;
};

export type PortalNotificationsSummary = {
  items: PortalNotificationItem[];
  /** Pastilles du menu, par adresse. */
  navBadges: PortalNavBadges;
  generatedAt: string;
};

export function formatNotificationLabel(template: string, count: number): string {
  return template.replace("{count}", String(count));
}

export async function buildPortalNotificationsSummary(
  user: User,
): Promise<PortalNotificationsSummary> {
  const items: PortalNotificationItem[] = [];
  const f = facadePortalNotifications;

  if (user.siteRole === SiteRole.VISITOR && !user.isBanned) {
    items.push({
      id: "visitor-access",
      label: f.visitorAccessPending,
      href: "/onboarding",
    });
  }

  const [queue, news] = await Promise.all([loadClientActReviewQueue(user), loadClientActNews(user)]);
  if (queue.count > 0) {
    items.push({
      // L'identifiant change à chaque nouvel envoi : un « lu » n'éteint pas l'alerte suivante.
      id: `client-acts-review-${queue.latest?.getTime() ?? 0}`,
      label: formatNotificationLabel(f.clientActsReview, queue.count),
      href: LEGAL_ACTS_REVIEW_HREF,
      count: queue.count,
    });
  }
  for (const n of news) items.push({ id: n.id, label: n.title, href: n.href ?? CLIENT_ACTS_HREF });
  const navBadges = { [LEGAL_ACTS_HREF]: queue.count, [CLIENT_ACTS_HREF]: news.length };

  if (hasMinRole(user.siteRole, SiteRole.ASSISTANT) && isStaffMatterUser(user)) {
    const matterUser = user as MatterAccessUser;
    const openMatters = await scorpDb.matter.count({
      where: {
        AND: [matterListWhere(matterUser), { status: MatterStatus.OPEN }],
      },
    });
    if (openMatters > 0) {
      items.push({
        id: "matters-open",
        label: formatNotificationLabel(f.openMattersLabel, openMatters),
        href: "/portal/matters",
        count: openMatters,
      });
    }
  }

  if (user.khandralasModerator) {
    const counts = await loadAdminNavCounts();
    if (counts.pendingAccessRequests > 0) {
      items.push({
        id: "admin-access",
        label: formatNotificationLabel(f.adminAccessPending, counts.pendingAccessRequests),
        href: "/admin/requests",
        count: counts.pendingAccessRequests,
      });
    }
    if (counts.pendingPatronRequests > 0) {
      items.push({
        id: "admin-patron",
        label: formatNotificationLabel(f.adminPatronPending, counts.pendingPatronRequests),
        href: "/admin/patron-requests",
        count: counts.pendingPatronRequests,
      });
    }
    if (counts.pendingB2bItems > 0) {
      items.push({
        id: "admin-b2b",
        label: formatNotificationLabel(f.adminB2bPending, counts.pendingB2bItems),
        href: "/admin/b2b-agreements",
        count: counts.pendingB2bItems,
      });
    }
  }

  return { items, navBadges, generatedAt: new Date().toISOString() };
}

const FORBIDDEN_KEYS = ["displayName", "title", "payload", "clientName", "matterTitle"];

export function assertSummaryHasNoPii(summary: PortalNotificationsSummary): void {
  const json = JSON.stringify(summary);
  for (const key of FORBIDDEN_KEYS) {
    if (json.includes(`"${key}"`)) {
      throw new Error(`summary_contains_forbidden_field:${key}`);
    }
  }
}