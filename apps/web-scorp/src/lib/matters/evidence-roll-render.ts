import { escapeHtml } from "@/lib/contracts/contract-signature-html";
import {
  matterAttorneySignatureSection,
  matterExportFooter,
  rasterMatterExportJpeg,
} from "@/lib/matters/matter-jpeg-export";
import { MatterExportKind, scorpDb } from "@khalandras/db-scorp";

export async function generateEvidenceRollJpeg(matterId: string, baseUrl: string, createdByUserId: string) {
  const matter = await scorpDb.matter.findUnique({ where: { id: matterId } });
  if (!matter) return { error: "not_found" as const };

  const attachments = await scorpDb.policeReportAttachment.findMany({
    where: { matterId },
    orderBy: { sortOrder: "asc" },
  });

  const rows = attachments
    .map(
      (a, i) =>
        `<tr><td>${i + 1}</td><td>${escapeHtml(a.caption ?? a.id.slice(0, 8))}</td><td>${escapeHtml(a.side)}</td><td>${escapeHtml(a.custodyStatus)}</td><td>${escapeHtml(a.originNote ?? "—")}</td></tr>`,
    )
    .join("");

  const sig = await matterAttorneySignatureSection(createdByUserId);
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
  body{font-family:Georgia,serif;padding:40px;color:#111}
  table{width:100%;border-collapse:collapse;font-size:11px}
  td,th{border:1px solid #ccc;padding:5px}
  </style></head><body>
  <h1>Bordereau de communication de pièces</h1>
  <p>Dossier ${escapeHtml(matter.number)} · ${escapeHtml(matter.title)}</p>
  <table><thead><tr><th>#</th><th>Pièce</th><th>Bord</th><th>Garde</th><th>Provenance</th></tr></thead>
  <tbody>${rows || "<tr><td colspan='5'>Aucune pièce indexée</td></tr>"}</tbody></table>
  ${sig}
  ${matterExportFooter()}
  </body></html>`;

  const discordMemo = [
    `## Bordereau de pièces · ${matter.number}`,
    `${attachments.length} pièce(s) indexée(s)`,
    "",
    "_S·CORP. · Los Santos, San Andreas_",
  ].join("\n");

  return rasterMatterExportJpeg({
    matterId,
    kind: MatterExportKind.EVIDENCE_ROLL,
    html,
    createdByUserId,
    baseUrl,
    apiPathSegment: "evidence-roll",
    discordMemo,
  });
}