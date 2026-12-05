import { loadContractTheme } from "@/lib/contracts/content-loader";
import { isDeliverablesFreshAtEpoch } from "@/lib/contracts/deliverables-fresh";

export function getDeliverablesEpoch(): Date | null {
  const raw = loadContractTheme().deliverablesEpoch?.trim();
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** PDF et images doivent être postérieurs à l’epoch du modèle. */
export function isDeliverablesFresh(contract: {
  pdfUpdatedAt: Date | string | null | undefined;
  sheetUpdatedAt: Date | string | null | undefined;
}): boolean {
  const epoch = getDeliverablesEpoch();
  return isDeliverablesFreshAtEpoch(
    epoch?.toISOString() ?? loadContractTheme().deliverablesEpoch,
    contract.pdfUpdatedAt,
    contract.sheetUpdatedAt,
  );
}

export function areDeliverablesStale(contract: {
  status: "DRAFT" | "FINAL";
  pdfUpdatedAt: Date | string | null;
  sheetUpdatedAt?: Date | string | null;
}): boolean {
  if (contract.status !== "FINAL") return false;
  return !isDeliverablesFresh({
    pdfUpdatedAt: contract.pdfUpdatedAt,
    sheetUpdatedAt: contract.sheetUpdatedAt ?? null,
  });
}