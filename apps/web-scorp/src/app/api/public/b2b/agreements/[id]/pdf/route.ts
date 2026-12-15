import { NextResponse } from "next/server";

type Ctx = { params: Promise<{ id: string }> };

/** PDF retiré pour les conventions B2B : lecture HTML / JPEG et page /b/{id} uniquement. */
export async function GET(_request: Request, _ctx: Ctx) {
  return NextResponse.json(
    { error: "pdf_retired", message: "Utilisez la page de lecture ou les images JPEG de la convention." },
    { status: 410 },
  );
}