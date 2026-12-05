import { notFound } from "next/navigation";
import { requireUser, hasMinRole } from "@/lib/session";
import { SiteRole } from "@khalandras/db-scorp";
import { canAccessContractsModule } from "@/lib/contracts/access";

export async function requireContractsPortalUser() {
  const ctx = await requireUser();
  if (!canAccessContractsModule(ctx.user)) {
    notFound();
  }
  return ctx;
}

export async function requireContractsStaff() {
  const ctx = await requireUser();
  if (!hasMinRole(ctx.user.siteRole, SiteRole.ASSISTANT)) {
    notFound();
  }
  return ctx;
}