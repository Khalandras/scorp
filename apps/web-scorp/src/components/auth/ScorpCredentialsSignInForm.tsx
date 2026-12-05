"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";

type Props = {
  callbackUrl?: string;
  loginUsernameLabel: string;
  passwordLabel: string;
  submitLabel: string;
};

export function ScorpCredentialsSignInForm({
  callbackUrl = "/portal",
  loginUsernameLabel,
  passwordLabel,
  submitLabel,
}: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="mt-6 flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setPending(true);
        setError(null);
        const fd = new FormData(e.currentTarget);
        const loginUsername = String(fd.get("loginUsername") ?? "");
        const password = String(fd.get("password") ?? "");
        void signIn("credentials", {
          loginUsername,
          password,
          redirect: false,
          callbackUrl,
        }).then((res) => {
          setPending(false);
          if (res?.error) {
            setError("Identifiant ou mot de passe incorrect.");
            return;
          }
          if (res?.url) {
            window.location.assign(res.url);
          }
        });
      }}
    >
      <label className="block text-sm">
        <span className="text-[var(--scorp-text)]">{loginUsernameLabel}</span>
        <input
          name="loginUsername"
          required
          autoComplete="username"
          className="scorp-field mt-2 w-full"
        />
      </label>
      <label className="block text-sm">
        <span className="text-[var(--scorp-text)]">{passwordLabel}</span>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="scorp-field mt-2 w-full"
        />
      </label>
      {error ? (
        <p className="rounded border border-red-900/80 bg-red-950/40 px-4 py-3 text-sm text-red-300">{error}</p>
      ) : null}
      <button type="submit" disabled={pending} className="scorp-btn-primary w-full disabled:opacity-60">
        {pending ? "Connexion…" : submitLabel}
      </button>
    </form>
  );
}