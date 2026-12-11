import { NextResponse } from "next/server";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { createB2bCounterpartyOrg } from "@/lib/b2b/create-b2b-counterparty-org";
import { scorpDb } from "@khalandras/db-scorp";

export async function POST(request: Request) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;

  let body: {
    displayName?: string;
    representativeName?: string;
    defaultSectorId?: string;
    authorOrgId?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (!body.displayName?.trim() || !body.representativeName?.trim() || !body.defaultSectorId || !body.authorOrgId) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  const result = await createB2bCounterpartyOrg(authResult.user, {
    displayName: body.displayName,
    representativeName: body.representativeName,
    defaultSectorId: body.defaultSectorId,
    authorOrgId: body.authorOrgId,
  });

  if ("error" in result) {
    const status =
      result.error === "forbidden" ? 403 : result.error === "author_not_found" ? 404 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  const organization = await scorpDb.employerOrganization.findUnique({
    where: { id: result.organizationId },
    select: {
      id: true,
      displayName: true,
      legalName: true,
      representativeName: true,
      defaultSectorId: true,
    },
  });

  return NextResponse.json({ organization }, { status: 201 });
}