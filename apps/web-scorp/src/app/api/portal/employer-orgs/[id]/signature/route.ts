import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { canEditEmployerOrg } from "@/lib/contracts/org-access";
import { canViewOrgContractDossier } from "@/lib/contracts/org-contract-dossier-access";
import { orgSignatureKeyFromUpload } from "@/lib/contracts/contract-theme";
import { readScorpMedia, saveScorpBinaryAtKey } from "@/lib/storage/scorp-storage";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

const MAX_BYTES = 512_000;

export async function GET(_request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const org = await scorpDb.employerOrganization.findUnique({ where: { id } });
  if (!org) return new NextResponse(null, { status: 404 });
  if (!(await canViewOrgContractDossier(user, org))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (!org.representativeSignatureStorageKey) return new NextResponse(null, { status: 404 });

  const file = await readScorpMedia(org.representativeSignatureStorageKey);
  if (!file) return new NextResponse(null, { status: 404 });

  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Cache-Control": "private, max-age=300",
    },
  });
}

export async function POST(request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const org = await scorpDb.employerOrganization.findUnique({ where: { id } });
  if (!org) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!canEditEmployerOrg(user, org)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const form = await request.formData();
  const file = form.get("signature");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "invalid_mime" }, { status: 400 });
  }
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length > MAX_BYTES) {
    return NextResponse.json({ error: "too_large" }, { status: 400 });
  }

  const relative = orgSignatureKeyFromUpload(id, file.type);
  await saveScorpBinaryAtKey(relative, file.type, buf);
  const updated = await scorpDb.employerOrganization.update({
    where: { id },
    data: { representativeSignatureStorageKey: relative },
  });
  return NextResponse.json({ organization: updated, signatureStorageKey: relative });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const org = await scorpDb.employerOrganization.findUnique({ where: { id } });
  if (!org) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!canEditEmployerOrg(user, org)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const updated = await scorpDb.employerOrganization.update({
    where: { id },
    data: { representativeSignatureStorageKey: null },
  });
  return NextResponse.json({ organization: updated });
}