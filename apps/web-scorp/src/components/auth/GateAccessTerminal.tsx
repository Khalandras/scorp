"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { signIn } from "next-auth/react";
import { ScorpDiscordSignInButton } from "@/components/auth/ScorpDiscordSignInButton";
import { AuthAccreditationSequence } from "@/components/auth/AuthAccreditationSequence";
import { LoginSeal } from "@/components/public/LoginSeal";
import { brand } from "@/content/brand";
import { facadeGate } from "@/content/facade";
import { suggestLoginUsernameFromCivilName } from "@/lib/portal/suggest-login-username";
import { validatePasswordStrength } from "@/lib/portal/password";

type Tab = "login" | "register";

export function GateAccessTerminal({
  initialInviteToken,
  defaultTab,
}: {
  initialInviteToken?: string;
  defaultTab?: Tab;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteFromUrl = searchParams.get("invite")?.trim() || searchParams.get("token")?.trim();
  const inviteToken = initialInviteToken || inviteFromUrl || "";

  const [tab, setTab] = useState<Tab>(defaultTab ?? (inviteToken ? "register" : "login"));
  const [showPassword, setShowPassword] = useState(false);
  const [loginUsername, setLoginUsername] = useState("");
  const [password, setPassword] = useState("");
  const [civilName, setCivilName] = useState("");
  const [registerUsername, setRegisterUsername] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sequence, setSequence] = useState(false);
  const [redirectPath, setRedirectPath] = useState("/onboarding");

  useEffect(() => {
    if (inviteToken) setTab("register");
  }, [inviteToken]);

  useEffect(() => {
    if (civilName.trim()) {
      setRegisterUsername(suggestLoginUsernameFromCivilName(civilName));
    }
  }, [civilName]);

  const pwdStrength = useMemo(() => {
    const err = validatePasswordStrength(registerPassword);
    if (!registerPassword) return null;
    return err ? "faible" : "solide";
  }, [registerPassword]);

  const finishAuth = useCallback((path: string) => {
    setRedirectPath(path);
    setSequence(true);
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const res = await signIn("credentials", {
      loginUsername,
      password,
      redirect: false,
      callbackUrl: "/portal",
    });
    setPending(false);
    if (res?.error) {
      setError(
        res.code === "rate_limit"
          ? facadeGate.loginErrorRateLimit
          : facadeGate.loginErrorCredentials,
      );
      return;
    }
    const sessionRes = await fetch("/api/auth/session", { credentials: "include" });
    const session = (await sessionRes.json().catch(() => null)) as { siteRole?: string } | null;
    const dest = session?.siteRole === "VISITOR" ? "/onboarding" : "/portal";
    finishAuth(dest);
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const body: Record<string, string> = {
      loginUsername: registerUsername,
      password: registerPassword,
      civilName,
    };
    if (inviteToken) body.inviteToken = inviteToken;

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      message?: string;
      redirectPath?: string;
      next?: string;
    };
    if (!res.ok) {
      setPending(false);
      setError(data.message ?? "Création de compte impossible.");
      return;
    }
    const signInRes = await signIn("credentials", {
      loginUsername: registerUsername,
      password: registerPassword,
      redirect: false,
    });
    setPending(false);
    if (signInRes?.error) {
      setError("Compte créé. Connectez-vous avec votre identifiant.");
      setTab("login");
      return;
    }
    const path = data.redirectPath ?? data.next ?? "/onboarding";
    finishAuth(path);
  }

  return (
    <>
      <AuthAccreditationSequence
        active={sequence}
        onComplete={() => {
          router.push(redirectPath);
          router.refresh();
        }}
      />
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-12 lg:grid lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14">
        <TriggerLeftColumn />
        <motion.div
          className="mt-10 rounded border border-[color-mix(in_srgb,var(--scorp-gold)_35%,transparent)] bg-[#09090B] p-6 shadow-2xl lg:mt-0 md:p-8"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="relative mb-8 flex gap-6 border-b border-[var(--scorp-border)] pb-2 text-sm">
            {(["login", "register"] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`relative pb-2 ${tab === t ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)]"}`}
                onClick={() => setTab(t)}
              >
                {t === "login" ? "Se connecter" : "Créer un accès"}
                {tab === t ? (
                  <motion.span
                    layoutId="gate-tab-indicator"
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-[var(--scorp-gold)]"
                  />
                ) : null}
              </button>
            ))}
          </div>

          {inviteToken ? (
            <p className="mb-6 rounded border border-[color-mix(in_srgb,var(--scorp-gold)_40%,transparent)] bg-[color-mix(in_srgb,var(--scorp-gold)_8%,transparent)] px-3 py-2 text-xs text-[var(--scorp-gold)]">
              Accréditation nominative du cabinet détectée.
            </p>
          ) : null}

          {error ? <p className="mb-4 text-sm text-red-300">{error}</p> : null}

          {tab === "login" ? (
            <form className="flex flex-col gap-4" onSubmit={(e) => void handleLogin(e)}>
              <label className="text-sm">
                <span className="text-xs text-[var(--scorp-muted)]">Identifiant cabinet</span>
                <input
                  autoFocus
                  className="scorp-field mt-2 w-full"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  autoComplete="username"
                  required
                />
              </label>
              <label className="text-sm">
                <span className="text-xs text-[var(--scorp-muted)]">Mot de passe</span>
                <div className="relative mt-2">
                  <input
                    type={showPassword ? "text" : "password"}
                    className="scorp-field w-full pr-12"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-[var(--scorp-muted)]"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? "Masquer" : "Afficher"}
                  </button>
                </div>
              </label>
              <button type="submit" className="scorp-btn-primary mt-2 w-full" disabled={pending}>
                {pending ? "…" : "Accéder à l'espace interne"}
              </button>
              <a href="/api/auth/reset-session" className="text-center text-xs text-[var(--scorp-muted)] underline">
                Réinitialiser la session
              </a>
            </form>
          ) : (
            <form className="flex flex-col gap-4" onSubmit={(e) => void handleRegister(e)}>
              <label className="text-sm">
                <span className="text-xs text-[var(--scorp-muted)]">Nom &amp; prénom</span>
                <input
                  className="scorp-field mt-2 w-full"
                  value={civilName}
                  onChange={(e) => setCivilName(e.target.value)}
                  required
                  placeholder="Marcus Vance"
                />
              </label>
              <label className="text-sm">
                <span className="text-xs text-[var(--scorp-muted)]">Identifiant souhaité</span>
                <input
                  className="scorp-field mt-2 w-full"
                  value={registerUsername}
                  onChange={(e) => setRegisterUsername(e.target.value)}
                  autoComplete="username"
                  required
                />
              </label>
              <label className="text-sm">
                <span className="text-xs text-[var(--scorp-muted)]">Mot de passe</span>
                <input
                  type="password"
                  className="scorp-field mt-2 w-full"
                  value={registerPassword}
                  onChange={(e) => setRegisterPassword(e.target.value)}
                  minLength={12}
                  required
                />
                {pwdStrength ? (
                  <span className="mt-1 block text-xs text-[var(--scorp-muted)]">
                    Robustesse : {pwdStrength}
                  </span>
                ) : null}
              </label>
              <button type="submit" className="scorp-btn-primary mt-2 w-full" disabled={pending}>
                {pending ? "…" : "Ouvrir mon accès S·CORP."}
              </button>
              {!inviteToken ? (
                <Link href="/invitation" className="text-center text-xs text-[var(--scorp-muted)] underline">
                  Accréditation nominative reçue ?
                </Link>
              ) : null}
            </form>
          )}
        </motion.div>
      </div>
    </>
  );
}

function TriggerLeftColumn() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <LoginSeal className="[&_svg]:h-20 [&_svg]:w-20" />
        <p className="font-display mt-6 text-3xl text-white">S· CORP.</p>
        <p className="mt-2 text-sm text-[var(--scorp-muted)]">{brand.shortName} · Los Santos</p>
        <p className="mt-4 inline-block rounded border border-[var(--scorp-border)] px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-[var(--scorp-gold)]">
          {facadeGate.internalBadge}
        </p>
      </div>
      <ul className="space-y-4 text-sm text-[var(--scorp-muted)]">
        <li>
          <span className="text-white">Particulier &amp; justiciable</span>
          <br />
          {facadeGate.profileIndividual}
        </li>
        <li>
          <span className="text-white">Dirigeant d&apos;entreprise</span>
          <br />
          {facadeGate.profileEmployer}
        </li>
        <li>
          <span className="text-white">Accrédité cabinet</span>
          <br />
          {facadeGate.profileStaff}
        </li>
      </ul>
      <div>
        <ScorpDiscordSignInButton
          label="Continuer avec Discord"
          className="scorp-btn-primary w-full"
          callbackUrl="/onboarding"
        />
        <p className="mt-4 text-center text-[10px] uppercase tracking-[0.25em] text-[var(--scorp-muted)]">
          Ou par identifiant cabinet
        </p>
      </div>
    </div>
  );
}