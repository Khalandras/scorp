"use server";

import { revalidatePath } from "next/cache";
import { HostedAssetSource } from "@khalandras/db-scorp";
import { fetchImageFromUrl } from "@/lib/hosted-asset/fetch-image-from-url";
import { createHostedAsset, deleteHostedAssetById } from "@/lib/hosted-asset/persist-hosted-image";
import { validateHostedImageFile } from "@/lib/hosted-asset/validate-hosted-image";
import { requireStaff } from "@/lib/session";
import { scorpDb } from "@khalandras/db-scorp";

export type HostedAssetActionResult =
  | { ok: true; id?: string }
  | { ok: false; error: string };

function revalidateHosted() {
  revalidatePath("/admin/hosted");
}

export async function uploadHostedAssetFile(formData: FormData): Promise<HostedAssetActionResult> {
  const { user } = await requireStaff();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Fichier manquant." };
  }
  const label = String(formData.get("label") ?? "").trim() || null;
  const sourceRaw = String(formData.get("source") ?? "FILE");
  const source =
    sourceRaw === "PASTE" ? HostedAssetSource.PASTE : HostedAssetSource.FILE;

  const validated = await validateHostedImageFile(file);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const result = await createHostedAsset({
    data: validated.data,
    mimeType: validated.mimeType,
    source,
    uploadedById: user.id,
    label,
    originalName: file.name || null,
  });
  if (!result.ok) return result;
  revalidateHosted();
  return { ok: true, id: result.id };
}

export async function importHostedAssetFromUrl(formData: FormData): Promise<HostedAssetActionResult> {
  const { user } = await requireStaff();
  const url = String(formData.get("url") ?? "").trim();
  const label = String(formData.get("label") ?? "").trim() || null;
  if (!url) return { ok: false, error: "URL manquante." };

  const fetched = await fetchImageFromUrl(url);
  if (!fetched.ok) return { ok: false, error: fetched.error };

  const result = await createHostedAsset({
    data: fetched.data,
    mimeType: fetched.mimeType,
    source: HostedAssetSource.URL,
    uploadedById: user.id,
    label,
    originalName: fetched.originalName,
  });
  if (!result.ok) return result;
  revalidateHosted();
  return { ok: true, id: result.id };
}

export async function deleteHostedAsset(formData: FormData): Promise<HostedAssetActionResult> {
  await requireStaff();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { ok: false, error: "Identifiant manquant." };
  const ok = await deleteHostedAssetById(id);
  if (!ok) return { ok: false, error: "Fichier introuvable." };
  revalidateHosted();
  return { ok: true };
}

export async function updateHostedAssetLabel(formData: FormData): Promise<HostedAssetActionResult> {
  await requireStaff();
  const id = String(formData.get("id") ?? "").trim();
  const label = String(formData.get("label") ?? "").trim();
  if (!id) return { ok: false, error: "Identifiant manquant." };
  await scorpDb.hostedAsset.update({
    where: { id },
    data: { label: label || null },
  });
  revalidateHosted();
  return { ok: true };
}