import { NextResponse } from "next/server";
import { loadB2bCatalog, loadSectorServicesDefaults } from "@/lib/contracts/b2b/b2b-agreement-registry";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";

export async function GET() {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const catalog = loadB2bCatalog();
  const sectorDefaults = loadSectorServicesDefaults();
  return NextResponse.json({ catalog, sectorDefaults });
}