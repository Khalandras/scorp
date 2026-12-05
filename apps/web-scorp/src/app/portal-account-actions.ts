"use server";

import { revalidatePath } from "next/cache";
import { scorpDb } from "@khalandras/db-scorp";
import { requireUser } from "@/lib/session";
import { hashPassword, validatePasswordStrength, verifyPassword } from "@/lib/portal/password";
import { normalizeLoginUsername, validateLoginUsername } from "@/lib/portal/login-username";
import { setDiscordLinkCookie } from "@/lib/portal/discord-link-cookie";

export async function changePortalPassword(formData: FormData) {
  const { user } = await requireUser();
  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (!user.passwordHash) {
    return { error: "no_password" as const };
  }
  if (!(await verifyPassword(current, user.passwordHash))) {
    return { error: "bad_current" as const };
  }
  if (next !== confirm) {
    return { error: "mismatch" as const };
  }
  const pwdErr = validatePasswordStrength(next);
  if (pwdErr) {
    return { error: "weak", message: pwdErr };
  }

  const passwordHash = await hashPassword(next);
  await scorpDb.user.update({ where: { id: user.id }, data: { passwordHash } });
  revalidatePath("/portal/compte");
  return { ok: true as const };
}

export async function setPortalLoginUsername(formData: FormData) {
  const { user } = await requireUser();
  if (user.loginUsername) {
    return { error: "already_set" as const };
  }
  const raw = String(formData.get("loginUsername") ?? "");
  const err = validateLoginUsername(raw);
  if (err) return { error: "invalid_username", message: err };
  const loginUsername = normalizeLoginUsername(raw);
  const taken = await scorpDb.user.findUnique({ where: { loginUsername } });
  if (taken) return { error: "taken" as const };

  const password = String(formData.get("password") ?? "");
  const pwdErr = validatePasswordStrength(password);
  if (pwdErr) return { error: "weak", message: pwdErr };

  const passwordHash = await hashPassword(password);
  await scorpDb.user.update({
    where: { id: user.id },
    data: { loginUsername, passwordHash },
  });
  revalidatePath("/portal/compte");
  return { ok: true as const };
}

export async function startDiscordLink() {
  const { user } = await requireUser();
  if (user.discordId) {
    return { error: "already_linked" as const };
  }
  await setDiscordLinkCookie(user.id);
  return { ok: true as const };
}

export async function unlinkDiscordAccount() {
  const { user } = await requireUser();
  if (!user.discordId) return { ok: true as const };
  if (!user.passwordHash) {
    return { error: "need_password" as const };
  }
  await scorpDb.user.update({
    where: { id: user.id },
    data: { discordId: null, discordUsername: "" },
  });
  revalidatePath("/portal/compte");
  return { ok: true as const };
}