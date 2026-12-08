import { redirect } from "next/navigation";
import { canGenerateAdminMandates } from "@/lib/admin/mandate-access";
import { requireUser } from "@/lib/session";
import { notFound } from "next/navigation";

export default async function HumaneMandateRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ orgId?: string }>;
}) {
  const { user } = await requireUser();
  if (!canGenerateAdminMandates(user)) notFound();
  const sp = await searchParams;
  const q = new URLSearchParams({ template: "enterprise_mandate" });
  const orgId = sp.orgId?.trim();
  if (orgId) q.set("orgId", orgId);
  redirect(`/portal/tools/engagements?${q.toString()}`);
}