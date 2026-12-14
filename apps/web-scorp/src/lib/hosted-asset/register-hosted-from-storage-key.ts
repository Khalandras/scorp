import { HostedAssetSource, scorpDb } from "@khalandras/db-scorp";
import {
  isAllowedScorpMediaRelativePath,
  scorpMediaRelativeFromStorageKey,
} from "@/lib/storage/scorp-storage";

const COMMIS_BORDEREAU_PATH =
  /^commis\/bordereau\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\/sheet\.jpg$/i;

const ENGAGEMENT_STACKED_PATH = /^engagements\/[a-z0-9]+\/v\d+\/sheet-stacked\.jpg$/i;
const LEGAL_ACT_PAGE_PATH = /^legal-acts\/[a-z0-9]+\/rev-\d+\/page-\d+\.jpg$/i;
const MATTER_EXPORT_PATH =
  /^matters\/[a-z0-9-]+\/(audience-kit|plea-offer|summons|evidence-roll)\/[a-f0-9-]+\.jpg$/i;
const SENTENCE_SHEET_PATH = /^sentence-sheets\/[a-zA-Z0-9-]+\/sheet\.jpg$/i;
const CONTRACT_FICHE_STACKED_PATH = /^contracts\/[a-z0-9]+\/fiche\/sheet-stacked\.jpg$/i;
const CONTRACT_FULL_STACKED_PATH = /^contracts\/[a-z0-9]+\/full\/sheet-stacked\.jpg$/i;
const B2B_FULL_STACKED_PATH = /^b2b\/[a-z0-9]+\/full\/sheet-stacked\.jpg$/i;

function isAllowedHostedRelativePath(relative: string): boolean {
  if (!isAllowedScorpMediaRelativePath(relative)) return false;
  return (
    COMMIS_BORDEREAU_PATH.test(relative) ||
    ENGAGEMENT_STACKED_PATH.test(relative) ||
    LEGAL_ACT_PAGE_PATH.test(relative) ||
    MATTER_EXPORT_PATH.test(relative) ||
    SENTENCE_SHEET_PATH.test(relative) ||
    CONTRACT_FICHE_STACKED_PATH.test(relative) ||
    CONTRACT_FULL_STACKED_PATH.test(relative) ||
    B2B_FULL_STACKED_PATH.test(relative)
  );
}

export type RegisterHostedFromStorageKeyInput = {
  storageKey: string;
  mimeType: string;
  byteSize: number;
  uploadedById: string;
  label?: string | null;
  originalName?: string | null;
};

export async function registerHostedAssetFromStorageKey(
  input: RegisterHostedFromStorageKeyInput,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const relative = scorpMediaRelativeFromStorageKey(input.storageKey);
  if (!isAllowedHostedRelativePath(relative)) {
    return { ok: false, error: "chemin_non_autorise" };
  }
  if (input.byteSize < 1) {
    return { ok: false, error: "fichier_vide" };
  }

  const row = await scorpDb.hostedAsset.create({
    data: {
      storageKey: input.storageKey,
      mimeType: input.mimeType,
      byteSize: input.byteSize,
      label: input.label?.trim().slice(0, 200) || null,
      originalName: input.originalName?.trim().slice(0, 200) || "bordereau.jpg",
      source: HostedAssetSource.FILE,
      uploadedById: input.uploadedById,
    },
  });

  return { ok: true, id: row.id };
}