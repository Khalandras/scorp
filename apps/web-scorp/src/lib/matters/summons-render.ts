import { escapeHtml } from "@/lib/contracts/contract-signature-html";
import {
  matterAttorneySignatureSection,
  matterExportFooter,
  rasterMatterExportJpeg,
} from "@/lib/matters/matter-jpeg-export";
import { MatterExportKind, scorpDb } from "@khalandras/db-scorp";

export type SummonsInput = {
  recipientName: string;
  subject: string;
  deadlineDays: number;
  consequences: string;
};

export async function generateSummonsJpeg(
  matterId: string,
  baseUrl: string,
  createdByUserId: string,
  input: SummonsInput,
) {
  const matter = await scorpDb.matter.findUnique({ where: { id: matterId } });
  if (!matter) return { error: "not_found" as const };

  const sig = await matterAttorneySignatureSection(createdByUserId);
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
  body{font-family:Georgia,serif;padding:40px;color:#111;line-height:1.5}
  h1{font-size:20px} .muted{color:#555;font-size:11px}
  </style></head><body>
  <h1>Mise en demeure officielle</h1>
  <p class="muted">Dossier ${escapeHtml(matter.number)} · ${escapeHtml(matter.title)}</p>
  <p><strong>Destinataire :</strong> ${escapeHtml(input.recipientName)}</p>
  <p><strong>Objet :</strong> ${escapeHtml(input.subject)}</p>
  <p>Le cabinet S·CORP. vous enjoint de régulariser votre situation sous un délai de <strong>${input.deadlineDays}</strong> jours à compter de la notification du présent acte.</p>
  <p>${escapeHtml(input.consequences)}</p>
  <p>Faute de réponse dans ce délai, les suites prévues par le droit de l&apos;État de San Andreas pourront être engagées sans autre avis.</p>
  ${sig}
  ${matterExportFooter()}
  </body></html>`;

  const discordMemo = [
    `## Mise en demeure · ${matter.number}`,
    `Destinataire : **${input.recipientName}**`,
    input.subject,
    `Délai : ${input.deadlineDays} jours`,
    "",
    "_S·CORP. · Los Santos, San Andreas_",
  ].join("\n");

  return rasterMatterExportJpeg({
    matterId,
    kind: MatterExportKind.SUMMONS,
    html,
    createdByUserId,
    baseUrl,
    apiPathSegment: "summons",
    discordMemo,
  });
}