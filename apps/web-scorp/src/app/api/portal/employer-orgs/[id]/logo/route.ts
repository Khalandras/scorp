import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { canEditEmployerOrg } from "@/lib/contracts/org-access";
import { canViewOrgContractDossier } from "@/lib/contracts/org-contract-dossier-access";
import { orgLogoKeyFromUpload } from "@/lib/contracts/contract-theme";
import { processOrgLogoUpload } from "@/lib/contracts/org-logo-process";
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
  if (!org.logoStorageKey) return new NextResponse(null, { status: 404 });

  const file = await readScorpMedia(org.logoStorageKey);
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
  const file = form.get("logo");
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

  const processed = await processOrgLogoUpload(buf);
  const relative = orgLogoKeyFromUpload(id, processed.mimeType);
  await saveScorpBinaryAtKey(relative, processed.mimeType, processed.data);
  const updated = await scorpDb.employerOrganization.update({
    where: { id },
    data: { logoStorageKey: relative },
  });
  return NextResponse.json({
    organization: updated,
    logoStorageKey: relative,
    logoProcessed: processed.processed,
    hadTransparency: processed.hadTransparency,
  });
}