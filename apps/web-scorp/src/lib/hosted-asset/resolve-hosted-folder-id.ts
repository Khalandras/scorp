import { scorpDb } from "@khalandras/db-scorp";

export async function resolveHostedFolderIdFromForm(
  raw: FormDataEntryValue | null | undefined,
): Promise<{ ok: true; folderId: string | null } | { ok: false; error: string }> {
  const id = String(raw ?? "").trim();
  if (!id) return { ok: true, folderId: null };
  if (id.length > 40 || !/^[a-z0-9]+$/i.test(id)) {
    return { ok: false, error: "Dossier invalide." };
  }
  const folder = await scorpDb.hostedFolder.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!folder) return { ok: false, error: "Dossier introuvable." };
  return { ok: true, folderId: id };
}