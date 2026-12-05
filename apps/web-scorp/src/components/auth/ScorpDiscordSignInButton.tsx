"use client";

import { signIn } from "next-auth/react";

export function ScorpDiscordSignInButton({
  label,
  className,
  callbackUrl,
}: {
  label: string;
  className?: string;
  callbackUrl?: string;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        const target =
          callbackUrl?.startsWith("/") ? `${window.location.origin}${callbackUrl}` : callbackUrl ?? `${window.location.origin}/portal`;
        void signIn("discord", { callbackUrl: target });
      }}
    >
      {label}
    </button>
  );
}
