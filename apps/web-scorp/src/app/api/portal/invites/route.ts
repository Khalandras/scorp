import { NextResponse } from "next/server";
import { PortalInviteKind, PortalInviteStatus, scorpDb } from "@khalandras/db-scorp";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { isContractsStaff } from "@/lib/contracts/access";
import { canManageOrgGovernance } from "@/lib/portal/org-governance-auth";
import {
  hashPortalInviteToken,
  newPortalInviteToken,
  portalInviteAbsoluteUrl,
  portalInviteExpiry,
} from "@/lib/portal-invite";
import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";
import { z } from "zod";

const bodySchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("EMPLOYER_OWNER"),
    employerOrgId: z.string().min(1),
  }),
  z.object({
    kind: z.literal("EMPLOYER_CO_OWNER"),
    employerOrgId: z.string().min(1),
  }),
  z.object({
    kind: z.literal("CLIENT_RECORD"),
    clientRecordId: z.string().min(1),
  }),
  z.object({
    kind: z.literal("MATTER_CLIENT"),
    matterId: z.string().min(1),
  }),
  z.object({
    kind: z.literal("ORG_B2B_SIGNER"),
    employerOrgId: z.string().min(1),
    interOrgAgreementId: z.string().min(1).optional(),
    redirectPath: z.string().min(1).optional(),
  }),
]);

export async function POST(request: Request) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const kind = parsed.data.kind;
  if (kind === "EMPLOYER_CO_OWNER") {
    const org = await scorpDb.employerOrganization.findUnique({
      where: { id: parsed.data.employerOrgId },
    });
    if (!org || org.status !== "ACTIVE" || !org.ownerUserId) {
      return NextResponse.json({ error: "org_not_found" }, { status: 404 });
    }
    if (!(await canManageOrgGovernance(user, org.id))) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
  } else if (!isContractsStaff(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const token = newPortalInviteToken();
  const tokenHash = hashPortalInviteToken(token);
  const expiresAt = portalInviteExpiry();

  if (parsed.data.kind === "EMPLOYER_OWNER") {
    const org = await scorpDb.employerOrganization.findUnique({ where: { id: parsed.data.employerOrgId } });
    if (!org || org.status !== "ACTIVE") {
      return NextResponse.json({ error: "org_not_found" }, { status: 404 });
    }
    await scorpDb.portalInvite.create({
      data: {
        kind: PortalInviteKind.EMPLOYER_OWNER,
        tokenHash,
        employerOrgId: org.id,
        expiresAt,
        createdByUserId: user.id,
        status: PortalInviteStatus.ACTIVE,
      },
    });
  } else if (parsed.data.kind === "EMPLOYER_CO_OWNER") {
    const org = await scorpDb.employerOrganization.findUnique({ where: { id: parsed.data.employerOrgId } });
    if (!org || org.status !== "ACTIVE" || !org.ownerUserId) {
      return NextResponse.json({ error: "org_not_found" }, { status: 404 });
    }
    await scorpDb.portalInvite.create({
      data: {
        kind: PortalInviteKind.EMPLOYER_CO_OWNER,
        tokenHash,
        employerOrgId: org.id,
        expiresAt,
        createdByUserId: user.id,
        status: PortalInviteStatus.ACTIVE,
      },
    });
  } else if (parsed.data.kind === "CLIENT_RECORD") {
    const record = await scorpDb.clientRecord.findUnique({ where: { id: parsed.data.clientRecordId } });
    if (!record) return NextResponse.json({ error: "client_not_found" }, { status: 404 });
    await scorpDb.portalInvite.create({
      data: {
        kind: PortalInviteKind.CLIENT_RECORD,
        tokenHash,
        clientRecordId: record.id,
        expiresAt,
        createdByUserId: user.id,
        status: PortalInviteStatus.ACTIVE,
      },
    });
  } else if (parsed.data.kind === "ORG_B2B_SIGNER") {
    const org = await scorpDb.employerOrganization.findUnique({ where: { id: parsed.data.employerOrgId } });
    if (!org || org.status !== "ACTIVE") {
      return NextResponse.json({ error: "org_not_found" }, { status: 404 });
    }
    const metadata: Record<string, string> = { targetOrgId: org.id };
    if (parsed.data.interOrgAgreementId) {
      metadata.interOrgAgreementId = parsed.data.interOrgAgreementId;
      metadata.redirectPath =
        parsed.data.redirectPath ?? `/portal/conventions/${parsed.data.interOrgAgreementId}`;
    }
    await scorpDb.portalInvite.create({
      data: {
        kind: PortalInviteKind.ORG_B2B_SIGNER,
        tokenHash,
        employerOrgId: org.id,
        interOrgAgreementId: parsed.data.interOrgAgreementId,
        metadataJson: metadata,
        expiresAt,
        createdByUserId: user.id,
        status: PortalInviteStatus.ACTIVE,
      },
    });
  } else {
    const matter = await scorpDb.matter.findUnique({
      where: { id: parsed.data.matterId },
      select: { id: true, clientRecordId: true },
    });
    if (!matter) return NextResponse.json({ error: "matter_not_found" }, { status: 404 });
    await scorpDb.portalInvite.create({
      data: {
        kind: PortalInviteKind.MATTER_CLIENT,
        tokenHash,
        matterId: matter.id,
        clientRecordId: matter.clientRecordId,
        expiresAt,
        createdByUserId: user.id,
        status: PortalInviteStatus.ACTIVE,
      },
    });
  }

  const url = portalInviteAbsoluteUrl(token, scorpPublicBaseUrl());
  return NextResponse.json({ url, expiresAt: expiresAt.toISOString() });
}

export async function GET(request: Request) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  if (!isContractsStaff(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const sp = new URL(request.url).searchParams;
  const employerOrgId = sp.get("employerOrgId")?.trim();
  const clientRecordId = sp.get("clientRecordId")?.trim();
  const matterId = sp.get("matterId")?.trim();
  const interOrgAgreementId = sp.get("interOrgAgreementId")?.trim();

  const where =
    employerOrgId != null && employerOrgId.length > 0
      ? { employerOrgId }
      : clientRecordId != null && clientRecordId.length > 0
        ? { clientRecordId }
        : matterId != null && matterId.length > 0
          ? { matterId }
          : interOrgAgreementId != null && interOrgAgreementId.length > 0
            ? { interOrgAgreementId }
            : null;

  if (!where) {
    return NextResponse.json({ error: "missing_scope" }, { status: 400 });
  }

  const invites = await scorpDb.portalInvite.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      kind: true,
      status: true,
      expiresAt: true,
      consumedAt: true,
      createdAt: true,
      revokedAt: true,
    },
  });

  return NextResponse.json({ invites });
}