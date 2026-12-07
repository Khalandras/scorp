import { NextResponse } from "next/server";
import { getInboxApiUser } from "@/lib/inbox/api-auth";
import { loadPortalCockpitMetrics } from "@/lib/portal/cockpit-metrics";

export async function GET() {
  const auth = await getInboxApiUser();
  if ("error" in auth) return auth.error;

  const metrics = await loadPortalCockpitMetrics(auth.user);
  return NextResponse.json(metrics, {
    headers: { "Cache-Control": "private, no-store" },
  });
}