"use server";

import { revalidatePath } from "next/cache";
import { ProfileStatus, scorpDb } from "@khalandras/db-scorp";
import { requireUser } from "@/lib/session";
import {
  publicAvatarUrl,
  saveScorpBinary,
  scorpMediaRelativeFromStorageKey,
} from "@/lib/storage/scorp-storage";

const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const AVATAR_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function revalidateProfilePaths() {
  revalidatePath("/portal/compte");
  revalidatePath("/portal");
  revalidatePath("/");
}

async function ensureProfile(userId: string) {
  return scorpDb.userProfile.upsert({
    where: { userId },
    create: { userId, displayName: "Mon compte", profileStatus: ProfileStatus.DRAFT },
    update: {},
  });
}

export async function updateCabinetProfile(formData: FormData) {
  const { user } = await requireUser();
  const displayName = String(formData.get("displayName") ?? "").trim();
  if (!displayName) return;

  const title = String(formData.get("title") ?? "").trim() || null;
  const phoneRp = String(formData.get("phoneRp") ?? "").trim() || null;
  const bio = String(formData.get("bio") ?? "").trim() || null;

  const existing = await scorpDb.userProfile.findUnique({ where: { userId: user.id } });
  const status = existing?.profileStatus ?? ProfileStatus.DRAFT;

  await scorpDb.userProfile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      displayName,
      title,
      phoneRp,
      bio,
      profileStatus: status,
    },
    update: {
      displayName,
      title,
      phoneRp,
      bio,
      ...(status === ProfileStatus.ACTIVE ? {} : {}),
    },
  });
  revalidateProfilePaths();
}

export async function setProfileAvatarUrl(formData: FormData) {
  const { user } = await requireUser();
  const raw = String(formData.get("avatarUrl") ?? "").trim();
  if (!raw.startsWith("https://")) return;

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return;
  } catch {
    return;
  }

  await ensureProfile(user.id);
  await scorpDb.userProfile.update({
    where: { userId: user.id },
    data: { avatarUrl: raw },
  });
  revalidateProfilePaths();
}

export async function uploadProfileAvatar(formData: FormData) {
  const { user } = await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return;
  if (file.size > AVATAR_MAX_BYTES) return;
  const mime = file.type || "application/octet-stream";
  if (!AVATAR_MIME.has(mime)) return;

  const buf = Buffer.from(await file.arrayBuffer());
  const storageKey = await saveScorpBinary("avatars", user.id, mime, buf);
  const relative = scorpMediaRelativeFromStorageKey(storageKey);
  const fileName = relative.split("/").pop();
  if (!fileName) return;

  const avatarUrl = publicAvatarUrl(user.id, fileName);
  await ensureProfile(user.id);
  await scorpDb.userProfile.update({
    where: { userId: user.id },
    data: { avatarUrl },
  });
  revalidateProfilePaths();
}

export async function useDiscordAvatar() {
  const { user } = await requireUser();
  await ensureProfile(user.id);
  await scorpDb.userProfile.update({
    where: { userId: user.id },
    data: { avatarUrl: null },
  });
  revalidateProfilePaths();
}
