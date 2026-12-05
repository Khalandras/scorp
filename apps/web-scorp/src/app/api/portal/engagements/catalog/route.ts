import { NextResponse } from "next/server";
import { catalogForApi } from "@/lib/contracts/engagements/engagement-registry";
import { canGenerateEngagements } from "@/lib/engagements/engagement-access";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
import { hasMinRole } from "@/lib/session";
import { SiteRole } from "@khalandras/db-scorp";

export async function GET() {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const catalog = catalogForApi();
  const manager = canGenerateEngagements(user);
  const templates = catalog.templates.filter((t) => {
    if (t.audience === "manager") return manager;
    return hasMinRole(user.siteRole, SiteRole.ASSISTANT) || manager;
  });
  return NextResponse.json({ ...catalog, templates });
}