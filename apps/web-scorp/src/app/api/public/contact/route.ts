import { NextResponse } from "next/server";
import { facadeContact } from "@/content/facade";
import { createPublicInboxThread } from "@/lib/inbox/inbox-service";
import { clientIpFromRequest, isPublicContactRateLimited } from "@/lib/inbox/public-contact-rate";
import { InboxSubjectKind } from "@khalandras/db-scorp";

const KINDS = new Set<string>(Object.keys(facadeContact.subjectKinds));

export async function POST(request: Request) {
  const ip = clientIpFromRequest(request);
  if (isPublicContactRateLimited(ip)) {
    return NextResponse.json({ error: "Trop de demandes. Réessayez plus tard." }, { status: 429 });
  }

  let body: {
    subjectKind?: string;
    senderName?: string;
    senderContact?: string;
    message?: string;
    consent?: boolean;
    company?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps invalide." }, { status: 400 });
  }

  if (body.company?.trim()) {
    return NextResponse.json({ ok: true });
  }
  if (!body.consent) {
    return NextResponse.json({ error: "Consentement requis." }, { status: 400 });
  }

  const subjectKind = (body.subjectKind && KINDS.has(body.subjectKind)
    ? body.subjectKind
    : "GENERAL") as InboxSubjectKind;
  const senderName = body.senderName?.trim();
  const message = body.message?.trim();
  if (!senderName || senderName.length < 2) {
    return NextResponse.json({ error: "Nom requis." }, { status: 400 });
  }
  if (!message || message.length < 10) {
    return NextResponse.json({ error: "Message trop court." }, { status: 400 });
  }
  if (message.length > 8000) {
    return NextResponse.json({ error: "Message trop long." }, { status: 400 });
  }

  const label = facadeContact.subjectKinds[subjectKind as keyof typeof facadeContact.subjectKinds];
  const title = `${label} · ${senderName}`;

  await createPublicInboxThread({
    subjectKind,
    title,
    senderName,
    senderContact: body.senderContact?.trim(),
    message,
  });

  return NextResponse.json({ ok: true });
}