import { facadePortalNotifications } from "@/content/facade";
import { loadAdminNavCounts } from "@/lib/admin/load-admin-nav-counts";
import { isStaffMatterUser, matterListWhere, type MatterAccessUser } from "@/lib/matter-access";
import { hasMinRole } from "@/lib/session";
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

  return { items, generatedAt: new Date().toISOString() };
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