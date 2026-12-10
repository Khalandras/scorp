import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { scorpDb } from "@khalandras/db-scorp";
import { z } from "zod";

const schema = z.object({
  signatureText: z.string().max(120).optional(),
  signatureFont: z.string().max(80).optional(),
  signatureTitle: z.string().max(160).optional(),
});

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.isBanned) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  await scorpDb.userProfile.update({
    where: { userId: session.user.id },
    data: {
      signatureText: parsed.data.signatureText?.trim() || null,
      signatureFont: parsed.data.signatureFont?.trim() || null,
      signatureTitle: parsed.data.signatureTitle?.trim() || null,
    },
  });
  return NextResponse.json({ ok: true });
}