import { createHash } from "node:crypto";
import { escapeHtml } from "@/lib/contracts/contract-signature-html";
import { htmlToSentenceSheetJpeg } from "@/lib/legal/seven-sentence/raster-sheet";
import { saveScorpBinaryAtKey } from "@/lib/storage/scorp-storage";
import { formatSaIbanDisplay } from "@/lib/banking/sa-iban";
import { EngagementInstallmentStatus, scorpDb } from "@khalandras/db-scorp";

export async function generatePaymentReceiptJpeg(installmentId: string, actorUserId: string) {
  const installment = await scorpDb.engagementInstallment.findUnique({
    where: { id: installmentId },
    include: {
      engagement: true,
      receipt: true,
    },
  });
  if (!installment) return { error: "not_found" as const };
  if (installment.status !== EngagementInstallmentStatus.PAID) {
    return { error: "not_paid" as const };
  }
  if (installment.receipt) {
    return {
      storageKey: installment.receipt.storageKey,
      receiptId: installment.receipt.id,
    };
  }

  const paramsJson = installment.engagement.paramsJson as Record<string, unknown> | null;
  const cabinetIban = formatSaIbanDisplay(String(paramsJson?.cabinetIban ?? "LS7696599043"));
  const ibanLine = cabinetIban
    ? `<p><strong>IBAN cabinet :</strong> ${escapeHtml(cabinetIban)}</p>`
    : "";

  const amount =
    installment.amountCents != null
      ? `${(installment.amountCents / 100).toLocaleString("fr-FR")} $`
      : installment.percent != null
        ? `${installment.percent}%`
        : installment.inKindDescription ?? "—";

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
  body{font-family:Georgia,serif;padding:40px;color:#111}
  h1{font-size:20px} .muted{color:#555;font-size:11px}
  </style></head><body>
  <h1>Reçu d&apos;honoraires</h1>
  <p class="muted">${escapeHtml(installment.engagement.title)}</p>
  <p><strong>Libellé :</strong> ${escapeHtml(installment.label)}</p>
  <p><strong>Montant :</strong> ${escapeHtml(amount)}</p>
  <p><strong>Date :</strong> ${escapeHtml(
    (installment.paidAt ?? new Date()).toLocaleDateString("fr-FR"),
  )}</p>
  ${ibanLine}
  <p class="muted">S·CORP. · Los Santos, San Andreas</p>
  </body></html>`;

  const jpeg = await htmlToSentenceSheetJpeg(html);
  if (!jpeg) return { error: "raster_failed" as const };

  const storageKey = `engagements/${installment.engagementId}/receipts/${installmentId}.jpg`;
  await saveScorpBinaryAtKey(storageKey, "image/jpeg", jpeg);
  const sha256 = createHash("sha256").update(jpeg).digest("hex");

  const receipt = await scorpDb.paymentReceipt.create({
    data: {
      installmentId,
      storageKey,
      sha256,
      generatedByUserId: actorUserId,
    },
  });

  return { storageKey, receiptId: receipt.id };
}