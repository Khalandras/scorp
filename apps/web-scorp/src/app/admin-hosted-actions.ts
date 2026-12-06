"use server";

import { revalidatePath } from "next/cache";
import { HostedAssetSource, scorpDb } from "@khalandras/db-scorp";
import { fetchImageFromUrl } from "@/lib/hosted-asset/fetch-image-from-url";
import { createHostedAsset, deleteHostedAssetById } from "@/lib/hosted-asset/persist-hosted-image";
import { resolveHostedFolderIdFromForm } from "@/lib/hosted-asset/resolve-hosted-folder-id";
import { validateHostedImageFile } from "@/lib/hosted-asset/validate-hosted-image";
import { requireStaff } from "@/lib/session";

export type HostedAssetActionResult =
  | { ok: true; id?: string }
  | { ok: false; error: string };

function revalidateHosted() {
  revalidatePath("/admin/hosted");
}

function normalizeFolderName(raw: string): string | null {
  const name = raw.trim().slice(0, 120);
  return name || null;
}

async function resolveParentFolderId(
  raw: FormDataEntryValue | null | undefined,
): Promise<{ ok: true; parentId: string | null } | { ok: false; error: string }> {
  const id = String(raw ?? "").trim();
  if (!id) return { ok: true, parentId: null };
  if (id.length > 40 || !/^[a-z0-9]+$/i.test(id)) {
    return { ok: false, error: "Dossier parent invalide." };
  }
  const parent = await scorpDb.hostedFolder.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!parent) return { ok: false, error: "Dossier parent introuvable." };
  return { ok: true, parentId: id };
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

  const folderResolved = await resolveHostedFolderIdFromForm(formData.get("folderId"));
  if (!folderResolved.ok) return folderResolved;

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
    folderId: folderResolved.folderId,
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

  const folderResolved = await resolveHostedFolderIdFromForm(formData.get("folderId"));
  if (!folderResolved.ok) return folderResolved;

  const fetched = await fetchImageFromUrl(url);
  if (!fetched.ok) return { ok: false, error: fetched.error };

  const result = await createHostedAsset({
    data: fetched.data,
    mimeType: fetched.mimeType,
    source: HostedAssetSource.URL,
    uploadedById: user.id,
    label,
    originalName: fetched.originalName,
    folderId: folderResolved.folderId,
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

export async function moveHostedAssetToFolder(formData: FormData): Promise<HostedAssetActionResult> {
  await requireStaff();
  const assetId = String(formData.get("assetId") ?? "").trim();
  if (!assetId) return { ok: false, error: "Fichier manquant." };

  const folderResolved = await resolveHostedFolderIdFromForm(formData.get("folderId"));
  if (!folderResolved.ok) return folderResolved;

  const asset = await scorpDb.hostedAsset.findUnique({
    where: { id: assetId },
    select: { id: true },
  });
  if (!asset) return { ok: false, error: "Fichier introuvable." };

  await scorpDb.hostedAsset.update({
    where: { id: assetId },
    data: { folderId: folderResolved.folderId },
  });
  revalidateHosted();
  return { ok: true };
}

export async function createHostedFolder(formData: FormData): Promise<HostedAssetActionResult> {
  await requireStaff();
  const name = normalizeFolderName(String(formData.get("name") ?? ""));
  if (!name) return { ok: false, error: "Nom de dossier requis." };

  const parentResolved = await resolveParentFolderId(formData.get("parentId"));
  if (!parentResolved.ok) return parentResolved;

  const row = await scorpDb.hostedFolder.create({
    data: {
      name,
      parentId: parentResolved.parentId,
    },
  });
  revalidateHosted();
  return { ok: true, id: row.id };
}

export async function renameHostedFolder(formData: FormData): Promise<HostedAssetActionResult> {
  await requireStaff();
  const id = String(formData.get("id") ?? "").trim();
  const name = normalizeFolderName(String(formData.get("name") ?? ""));
  if (!id) return { ok: false, error: "Dossier manquant." };
  if (!name) return { ok: false, error: "Nom de dossier requis." };

  try {
    await scorpDb.hostedFolder.update({ where: { id }, data: { name } });
  } catch {
    return { ok: false, error: "Dossier introuvable." };
  }
  revalidateHosted();
  return { ok: true };
}

export async function deleteHostedFolder(formData: FormData): Promise<HostedAssetActionResult> {
  await requireStaff();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { ok: false, error: "Dossier manquant." };

  const [childCount, assetCount] = await Promise.all([
    scorpDb.hostedFolder.count({ where: { parentId: id } }),
    scorpDb.hostedAsset.count({ where: { folderId: id } }),
  ]);
  if (childCount > 0 || assetCount > 0) {
    return { ok: false, error: "Le dossier n'est pas vide." };
  }

  try {
    await scorpDb.hostedFolder.delete({ where: { id } });
  } catch {
    return { ok: false, error: "Dossier introuvable." };
  }
  revalidateHosted();
  return { ok: true };
}