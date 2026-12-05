import { NextResponse } from "next/server";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { sectorOfferingsForId } from "@/lib/b2b/sector-offerings-catalog";
import { lookupSector } from "@/lib/contracts/grille";

export async function GET(request: Request) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;

  const sectorId = new URL(request.url).searchParams.get("sectorId")?.trim();
  if (!sectorId) {
    return NextResponse.json({ error: "sector_required" }, { status: 400 });
  }
  if (!lookupSector(sectorId)) {
    return NextResponse.json({ error: "sector_not_found" }, { status: 404 });
  }

  return NextResponse.json({ offerings: sectorOfferingsForId(sectorId) });
}