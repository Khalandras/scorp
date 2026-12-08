"use client";

import Image from "next/image";
import Link from "next/link";
export type ScorpHeaderAccountProps = {
  displayName: string;
  imageUrl: string | null;
  profileHref: string;
};

export function ScorpHeaderAccount({ displayName, imageUrl, profileHref }: ScorpHeaderAccountProps) {
  const initial = displayName.trim().charAt(0).toUpperCase() || "?";

  return (
    <div className="scorp-header-account">
      <Link href={profileHref} className="scorp-header-account__link scorp-focus-ring" title={displayName}>
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt=""
            width={28}
            height={28}
            unoptimized
            className="scorp-header-account__avatar h-7 w-7 rounded-full object-cover ring-1 ring-[color-mix(in_srgb,var(--scorp-gold)_35%,transparent)]"
          />
        ) : (
          <span className="scorp-header-account__avatar flex h-7 w-7 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--scorp-gold)_18%,transparent)] text-xs font-medium text-[var(--scorp-gold)] ring-1 ring-[color-mix(in_srgb,var(--scorp-gold)_35%,transparent)]">
            {initial}
          </span>
        )}
        <span className="scorp-header-account__name max-w-[10rem] truncate">{displayName}</span>
      </Link>
      <button
        type="button"
        className="scorp-header-account__signout scorp-focus-ring"
        title="Déconnexion"
        aria-label="Déconnexion"
        onClick={() => {
          window.location.assign("/api/auth/sign-out?next=/");
        }}
      >
        <SignOutIcon />
      </button>
    </div>
  );
}

function SignOutIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-3.5 w-3.5" aria-hidden>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}
