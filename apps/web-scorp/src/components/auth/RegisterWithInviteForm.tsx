"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { messageForInviteFulfillError } from "@/lib/portal/invite-fulfill-errors";

type Props = {
  inviteToken: string;
  labels: {
    loginUsername: string;
    loginUsernameHint?: string;
    password: string;
    passwordConfirm: string;
    displayName: string;
    submit: string;
  };
};

export function RegisterWithInviteForm({ inviteToken, labels }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const fd = new FormData(e.currentTarget);
        const loginUsername = String(fd.get("loginUsername") ?? "");
        const password = String(fd.get("password") ?? "");
        const passwordConfirm = String(fd.get("passwordConfirm") ?? "");
        const displayName = String(fd.get("displayName") ?? "");
        if (password !== passwordConfirm) {
          setError("Les mots de passe ne correspondent pas.");
          return;
        }
        setPending(true);
        void fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ loginUsername, password, displayName, inviteToken }),
        })
          .then(async (res) => {
            const data = (await res.json().catch(() => ({}))) as {
              error?: string;
              message?: string;
              redirectPath?: string;
            };
            if (!res.ok) {
              if (data.message) setError(data.message);
              else if (data.error === "username_taken") setError("Cet identifiant est déjà pris.");
              else if (data.error === "invite_invalid") setError(messageForInviteFulfillError("invite_invalid"));
              else if (data.error === "invite_mismatch")
                setError("Rouvrez le lien d'invitation du cabinet, puis créez le compte depuis cette page.");
              else if (data.error) setError(messageForInviteFulfillError(data.error));
              else setError("Inscription impossible. Contactez le cabinet.");
              return;
            }
            const redirectPath = data.redirectPath ?? "/portal";
            const trySignIn = async () =>
              signIn("credentials", {
                loginUsername,
                password,
                redirect: false,
              });

            let signInRes = await trySignIn();
            if (signInRes?.error) {
              await new Promise((r) => setTimeout(r, 500));
              signInRes = await trySignIn();
            }
            if (signInRes?.error) {
              setError(
                "Compte créé. Connectez-vous avec votre identifiant cabinet depuis la page de connexion.",
              );
              return;
            }
            if (signInRes?.url) {
              window.location.assign(signInRes.url);
              return;
            }
            router.push(redirectPath);
            router.refresh();
          })
          .catch(() => {
            setError("Erreur réseau. Réessayez.");
          })
          .finally(() => {
            setPending(false);
          });
      }}
    >
      <input type="hidden" name="inviteToken" value={inviteToken} />
      <label className="block text-sm">
        <span className="text-[var(--scorp-text)]">{labels.loginUsername}</span>
        {labels.loginUsernameHint ? (
          <span className="mt-1 block text-xs text-[var(--scorp-muted)]">{labels.loginUsernameHint}</span>
        ) : null}
        <input name="loginUsername" required autoComplete="username" className="scorp-field mt-2 w-full" />
      </label>
      <label className="block text-sm">
        <span className="text-[var(--scorp-text)]">{labels.displayName}</span>
        <input name="displayName" required className="scorp-field mt-2 w-full" />
      </label>
      <label className="block text-sm">
        <span className="text-[var(--scorp-text)]">{labels.password}</span>
        <input
          name="password"
          type="password"
          required
          minLength={12}
          autoComplete="new-password"
          className="scorp-field mt-2 w-full"
        />
      </label>
      <label className="block text-sm">
        <span className="text-[var(--scorp-text)]">{labels.passwordConfirm}</span>
        <input
          name="passwordConfirm"
          type="password"
          required
          minLength={12}
          autoComplete="new-password"
          className="scorp-field mt-2 w-full"
        />
      </label>
      {error ? (
        <p className="rounded border border-red-900/80 bg-red-950/40 px-4 py-3 text-sm text-red-300">
          {error}{" "}
          {error.includes("Connectez-vous") ? (
            <Link href="/login" className="scorp-link">
              Page de connexion
            </Link>
          ) : null}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="scorp-btn-primary w-full disabled:opacity-60">
        {pending ? "Création…" : labels.submit}
      </button>
    </form>
  );
}