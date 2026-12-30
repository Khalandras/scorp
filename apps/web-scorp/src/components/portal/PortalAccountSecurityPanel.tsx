"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import {
  changePortalPassword,
  setPortalLoginUsername,
  startDiscordLink,
  unlinkDiscordAccount,
} from "@/app/portal-account-actions";
import { facadeAccount } from "@/content/facade";

type Props = {
  layout?: "default" | "cefTablet";
  loginUsername: string | null;
  hasPassword: boolean;
  discordLinked: boolean;
  discordUsername: string;
  inviteReturnHref?: string;
};

type ActionResult = { ok?: true; error?: string; message?: string };

function pickActionMessage(res: ActionResult, onError: Record<string, string>, success: string): string {
  if ("message" in res && typeof res.message === "string") return res.message;
  if ("ok" in res && res.ok) return success;
  if ("error" in res && res.error && onError[res.error]) return onError[res.error];
  return "Échec.";
}

export function PortalAccountSecurityPanel({
  layout: _layout = "default",
  loginUsername,
  hasPassword,
  discordLinked,
  discordUsername,
  inviteReturnHref,
}: Props) {
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <section className="portal-card space-y-4 p-4">
      <h2 className="font-display text-xl text-white">{facadeAccount.securityTitle}</h2>

      {loginUsername ? (
        <p className="text-sm text-[var(--scorp-muted)]">
          {facadeAccount.loginUsernameLabel} : <span className="text-[var(--scorp-text)]">{loginUsername}</span>
        </p>
      ) : (
        <form
          className="flex flex-col gap-3 text-sm"
          action={async (fd) => {
            const res = await setPortalLoginUsername(fd);
            setMsg(
              pickActionMessage(res, { taken: "Identifiant déjà pris.", invalid_username: "Identifiant invalide." }, "Identifiant enregistré."),
            );
            if ("ok" in res && res.ok && inviteReturnHref) {
              window.location.href = inviteReturnHref;
            }
          }}
        >
          <p className="text-[var(--scorp-muted)]">{facadeAccount.setUsernameHint}</p>
          <label>
            <span className="text-[var(--scorp-text)]">{facadeAccount.loginUsernameLabel}</span>
            <input name="loginUsername" required className="scorp-field mt-2 w-full" />
          </label>
          <label>
            <span className="text-[var(--scorp-text)]">{facadeAccount.newPasswordLabel}</span>
            <input name="password" type="password" required minLength={12} className="scorp-field mt-2 w-full" />
          </label>
          <button type="submit" className="scorp-btn-primary w-fit">
            {facadeAccount.setUsernameSubmit}
          </button>
        </form>
      )}

      {hasPassword ? (
        <form
          className="flex flex-col gap-3 border-t border-[var(--scorp-border)] pt-6 text-sm"
          action={async (fd) => {
            const res = await changePortalPassword(fd);
            setMsg(
              pickActionMessage(
                res,
                { bad_current: "Mot de passe actuel incorrect.", mismatch: "Les mots de passe ne correspondent pas." },
                "Mot de passe mis à jour.",
              ),
            );
          }}
        >
          <h3 className="font-medium text-white">{facadeAccount.changePasswordTitle}</h3>
          <label>
            <span>{facadeAccount.currentPasswordLabel}</span>
            <input name="currentPassword" type="password" required className="scorp-field mt-2 w-full" />
          </label>
          <label>
            <span>{facadeAccount.newPasswordLabel}</span>
            <input name="newPassword" type="password" required minLength={12} className="scorp-field mt-2 w-full" />
          </label>
          <label>
            <span>{facadeAccount.confirmPasswordLabel}</span>
            <input name="confirmPassword" type="password" required minLength={12} className="scorp-field mt-2 w-full" />
          </label>
          <button type="submit" className="scorp-btn-secondary w-fit">
            {facadeAccount.changePasswordSubmit}
          </button>
        </form>
      ) : null}

      <div className="border-t border-[var(--scorp-border)] pt-6 text-sm">
        <h3 className="font-medium text-white">{facadeAccount.discordTitle}</h3>
        <p className="mt-2 text-[var(--scorp-muted)]">
          {discordLinked
            ? `${facadeAccount.discordLinked} ${discordUsername || ""}`
            : facadeAccount.discordNotLinked}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {discordLinked ? (
            <button
              type="button"
              className="scorp-btn-secondary text-sm"
              disabled={!hasPassword}
              title={!hasPassword ? facadeAccount.discordUnlinkBlocked : undefined}
              onClick={() => {
                void unlinkDiscordAccount().then((res) => {
                  if ("error" in res && res.error === "need_password") {
                    setMsg(facadeAccount.discordUnlinkBlocked);
                    return;
                  }
                  window.location.reload();
                });
              }}
            >
              {facadeAccount.discordUnlink}
            </button>
          ) : (
            <button
              type="button"
              className="scorp-btn-secondary text-sm"
              onClick={() => {
                void startDiscordLink().then((res) => {
                  if ("error" in res) {
                    setMsg("Discord déjà associé.");
                    return;
                  }
                  void signIn("discord", { callbackUrl: "/portal/compte?discord=linked" });
                });
              }}
            >
              {facadeAccount.discordLink}
            </button>
          )}
        </div>
      </div>

      {msg ? <p className="text-sm text-amber-100">{msg}</p> : null}
    </section>
  );
}