import { randomUUID } from "node:crypto";
import {
  publicMatterExportSheetUrl,
  registerPrinterHostedUrl,
} from "@/lib/exports/public-export-urls";
import { computeSentence } from "@/lib/legal/seven-sentence/compute";
import { htmlToSentenceSheetJpeg } from "@/lib/legal/seven-sentence/raster-sheet";
import { chargesToSentenceLines, listMatterCharges } from "@/lib/matters/matter-charges";
import { resolveCorpusKey } from "@/lib/legal/legal-corpus";
import { formatAudienceKitDiscordMemo } from "@/lib/legal/seven-sentence/discord-export";
import { computeMatterChargeScenarios } from "@/lib/matters/matter-charge-scenarios";
import { saveScorpBinaryAtKey } from "@/lib/storage/scorp-storage";
import { MatterChargeProsecutionStatus, MatterExportKind, scorpDb } from "@khalandras/db-scorp";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function renderAudienceKitHtml(matterId: string, attorneyUserId?: string) {
  const matter = await scorpDb.matter.findUnique({
    where: { id: matterId },
    include: {
      clientRecord: true,
      participants: { orderBy: { sortOrder: "asc" } },
      charges: { orderBy: { sortOrder: "asc" } },
      assignments: { include: { user: { include: { profile: true } } } },
    },
  });
  if (!matter) return null;
  const lead = matter.assignments.find((a) => a.role === "LEAD");
  const leadName =
    lead?.user.profile?.displayName ?? lead?.user.discordUsername ?? "Cabinet";
  const retained = matter.charges.filter(
    (c) => c.retained && c.prosecutionStatus !== MatterChargeProsecutionStatus.DROPPED,
  );
  const corpusKey = resolveCorpusKey({ matterCorpus: matter.legalCorpusKey });
  const lines = chargesToSentenceLines(retained.length > 0 ? retained : matter.charges);
  const result = lines.length > 0 ? computeSentence(lines, { globalLawyer: true, corpusKey }) : null;

  const rows = matter.charges
    .map(
      (c) =>
        `<tr><td>${escapeHtml(c.label)}</td><td>${c.prosecutionStatus}</td><td>${c.strategy}</td><td>${c.retained ? "Oui" : "Non"}</td></tr>`,
    )
    .join("");

  const parts = matter.participants
    .map((p) => `<li>${escapeHtml(p.role)} · ${escapeHtml(p.displayName)}</li>`)
    .join("");

  const peine = result
    ? `<p>Amende indicative : ${result.retainedFine} $ · Détention : ${result.retainedCustodyMinutes} min</p>`
    : `<p class="muted">Aucune simulation chiffrée.</p>`;

  let sig = "";
  const sigUserId =
    attorneyUserId ?? matter.assignments.find((a) => a.role === "LEAD")?.userId ?? null;
  if (sigUserId) {
    const { matterAttorneySignatureSection } = await import("@/lib/matters/matter-jpeg-export");
    sig = await matterAttorneySignatureSection(sigUserId);
  }

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
    body{font-family:Georgia,serif;padding:32px;color:#111;max-width:720px}
    h1{font-size:22px} table{width:100%;border-collapse:collapse;font-size:12px;margin:12px 0}
    td,th{border:1px solid #ccc;padding:6px} .muted{color:#555;font-size:12px}
  </style></head><body>
  <h1>Kit d&apos;audience · ${escapeHtml(matter.number)}</h1>
  <p>${escapeHtml(matter.title)}</p>
  <p class="muted">Client : ${escapeHtml(matter.clientRecord?.displayName ?? "—")} · Avocat : ${escapeHtml(leadName)}</p>
  <h2>Parties</h2><ul>${parts || "<li>—</li>"}</ul>
  <h2>Chefs et stratégie</h2>
  <table><thead><tr><th>Chef</th><th>Accusation</th><th>Stratégie</th><th>Retenu</th></tr></thead><tbody>${rows}</tbody></table>
  <h2>Peine comparée</h2>${peine}
  ${sig}
  <p class="muted">S·CORP. · Los Santos, San Andreas</p>
  </body></html>`;
}

export async function generateAudienceKitJpeg(
  matterId: string,
  baseUrl: string,
  createdByUserId: string,
) {
  const html = await renderAudienceKitHtml(matterId, createdByUserId);
  if (!html) return { error: "not_found" as const };
  const jpeg = await htmlToSentenceSheetJpeg(html);
  if (!jpeg) return { error: "raster_failed" as const };
  const exportId = randomUUID();
  const key = `matters/${matterId}/audience-kit/${exportId}.jpg`;
  await saveScorpBinaryAtKey(key, "image/jpeg", jpeg);
  await scorpDb.matterExport.create({
    data: {
      id: exportId,
      matterId,
      kind: MatterExportKind.AUDIENCE_KIT,
      storageKey: key,
      createdByUserId,
    },
  });
  const jpegUrl = publicMatterExportSheetUrl(exportId, baseUrl);
  const printerUrl = await registerPrinterHostedUrl({
    storageKey: key,
    mimeType: "image/jpeg",
    byteSize: jpeg.length,
    uploadedById: createdByUserId,
    label: "Kit audience",
    originalName: "export.jpg",
  });
  const matter = await scorpDb.matter.findUnique({
    where: { id: matterId },
    select: {
      number: true,
      title: true,
      legalCorpusKey: true,
      clientRecord: { select: { displayName: true } },
    },
  });
  const scenarios = matter
    ? await computeMatterChargeScenarios(matterId, matter.legalCorpusKey)
    : null;
  const discordMemo = matter
    ? formatAudienceKitDiscordMemo({
        matterNumber: matter.number,
        matterTitle: matter.title,
        clientName: matter.clientRecord?.displayName ?? null,
        jpegUrl,
        pleaFine: scenarios?.plea?.retainedFine ?? null,
        trialFine: scenarios?.trial?.retainedFine ?? null,
      })
    : "";
  return { exportId, jpegUrl, printerUrl: printerUrl ?? jpegUrl, discordMemo };
}