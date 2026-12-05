import { NextResponse } from "next/server";
import { getAdminMandateApiUser } from "@/lib/admin/admin-mandate-api-auth";

export async function POST(request: Request) {
  const authResult = await getAdminMandateApiUser();
  if ("error" in authResult) return authResult.error;

  void request;

  return NextResponse.json(
    {
      error: "deprecated",
      hint: "Créer via Mandats clients → dossier ou À classer (humane_labs), puis générer le PDF (révisions archivées).",
    },
    { status: 410 },
  );
}