import { escapeHtml } from "@/lib/contracts/contract-signature-html";
import { computeMatterChargeScenarios } from "@/lib/matters/matter-charge-scenarios";
import { listMatterCharges } from "@/lib/matters/matter-charges";
import {
  matterAttorneySignatureSection,
  matterExportFooter,
  rasterMatterExportJpeg,
} from "@/lib/matters/matter-jpeg-export";
import { MatterChargeStrategy, MatterExportKind, scorpDb } from "@khalandras/db-scorp";

export async function generatePleaOfferJpeg(matterId: string, baseUrl: string, createdByUserId: string) {
  const matter = await scorpDb.matter.findUnique({
    where: { id: matterId },
    include: { clientRecord: true },
  });
  if (!matter) return { error: "not_found" as const };

  const charges = await listMatterCharges(matterId);
  const pleaCharges = charges.filter((c) => c.strategy === MatterChargeStrategy.PLEA && c.retained);
  const trialDropped = charges.filter((c) => c.strategy === MatterChargeStrategy.TRIAL && !c.retained);
  const scenarios = await computeMatterChargeScenarios(matterId, matter.legalCorpusKey);

  const rowsPlea = pleaCharges
    .map(
      (c) =>
        `<tr><td>${escapeHtml(c.label)}</td><td>Reconnu</td><td>${escapeHtml(c.prosecutionStatus)}</td></tr>`,
    )
    .join("");
  const rowsDrop = trialDropped
    .map((c) => `<tr><td>${escapeHtml(c.label)}</td><td>Abandon demandé</td><td></td></tr>`)
    .join("");

  const sig = await matterAttorneySignatureSection(createdByUserId);
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
  body{font-family:Georgia,serif;padding:40px;color:#111}
  h1{font-size:22px} table{width:100%;border-collapse:collapse;margin:12px 0}
  td,th{border:1px solid #ccc;padding:6px;font-size:12px} .muted{color:#555;font-size:11px}
  </style></head><body>
  <h1>Offre de transaction · ${escapeHtml(matter.number)}</h1>
  <p>${escapeHtml(matter.title)}</p>
  <p class="muted">Client : ${escapeHtml(matter.clientRecord?.displayName ?? "—")}</p>
  <h2>Chefs retenus en transaction</h2>
  <table><thead><tr><th>Chef</th><th>Position</th><th>Statut</th></tr></thead><tbody>${rowsPlea || "<tr><td colspan='3'>—</td></tr>"}</tbody></table>
  <h2>Chefs visés à l&apos;abandon</h2>
  <table><tbody>${rowsDrop || "<tr><td>—</td><td></td><td></td></tr>"}</tbody></table>
  <p><strong>Peine indicative transaction :</strong> ${scenarios?.plea?.retainedFine ?? "—"} $ · ${scenarios?.plea?.retainedCustodyMinutes ?? 0} min</p>
  ${sig}
  ${matterExportFooter()}
  </body></html>`;

  const discordMemo = [
    `## Offre de transaction · ${matter.number}`,
    matter.title,
    scenarios?.plea ? `Indicatif : **${scenarios.plea.retainedFine} $**` : "",
    "",
    "_S·CORP. · Los Santos, San Andreas_",
  ]
    .filter(Boolean)
    .join("\n");

  return rasterMatterExportJpeg({
    matterId,
    kind: MatterExportKind.PLEA_OFFER,
    html,
    createdByUserId,
    baseUrl,
    apiPathSegment: "plea-offer",
    discordMemo,
  });
}