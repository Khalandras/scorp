"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import {
  setProfileAvatarUrl,
  uploadProfileAvatar,
  useDiscordAvatar,
} from "@/app/profile-actions";
import { facadeAccount } from "@/content/facade";

export function ProfileAvatarEditor({
  displayName,
  previewUrl,
}: {
  displayName: string;
  previewUrl: string | null;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [url, setUrl] = useState("");
  const preview = previewUrl;
  const initial = displayName.trim().charAt(0).toUpperCase() || "?";

  function refresh() {
    startTransition(() => {
      router.refresh();
    });
  }

  async function uploadFile(file: File) {
    const fd = new FormData();
    fd.set("file", file);
    await uploadProfileAvatar(fd);
    refresh();
  }

  return (
    <div className="portal-card p-6">
      <h2 className="font-display text-xl text-white">{facadeAccount.portraitTitle}</h2>
      <p className="mt-2 text-sm text-[var(--scorp-muted)]">{facadeAccount.portraitHint}</p>

      <div className="mt-4 grid gap-4 md:grid-cols-[auto_1fr] md:items-start">
        {preview ? (
          <Image
            src={preview}
            alt=""
            width={80}
            height={80}
            unoptimized
            className="h-20 w-20 rounded-full object-cover ring-2 ring-[color-mix(in_srgb,var(--scorp-gold)_35%,transparent)]"
          />
        ) : (
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--scorp-gold)_15%,transparent)] text-2xl font-display text-[var(--scorp-gold)] ring-2 ring-[color-mix(in_srgb,var(--scorp-gold)_35%,transparent)]">
            {initial}
          </span>
        )}

        <div className="min-w-[min(100%,280px)] flex-1 space-y-4">
          <PasteZone disabled={pending} onFile={(file) => void uploadFile(file)} />

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void uploadFile(f);
            }}
          />
          <button
            type="button"
            disabled={pending}
            className="scorp-btn-ghost text-sm"
            onClick={() => fileRef.current?.click()}
          >
            {facadeAccount.pickFile}
          </button>

          <form
            className="flex flex-wrap gap-2"
            action={async (fd) => {
              fd.set("avatarUrl", url);
              await setProfileAvatarUrl(fd);
              refresh();
            }}
          >
            <input
              type="url"
              name="avatarUrl"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…"
              className="scorp-field min-w-0 flex-1 text-sm"
            />
            <button type="submit" disabled={pending || !url.startsWith("https://")} className="scorp-btn-primary text-sm">
              {facadeAccount.urlSave}
            </button>
          </form>

          <form
            action={async () => {
              await useDiscordAvatar();
              refresh();
            }}
          >
            <button type="submit" disabled={pending} className="scorp-link text-sm">
              {facadeAccount.useDiscord}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function PasteZone({
  disabled,
  onFile,
}: {
  disabled: boolean;
  onFile: (file: File) => void;
}) {
  const [active, setActive] = useState(false);

  return (
    <div
      role="textbox"
      tabIndex={0}
      aria-label={facadeAccount.pasteZone}
      className={`rounded border border-dashed px-4 py-3 text-center text-sm transition-colors ${
        active
          ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
          : "border-[var(--portal-border)] text-[var(--scorp-muted)]"
      }`}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onPaste={(e) => {
        if (disabled) return;
        const items = e.clipboardData?.items;
        if (!items) return;
        for (const item of items) {
          if (item.type.startsWith("image/")) {
            const file = item.getAsFile();
            if (file) {
              e.preventDefault();
              onFile(file);
              return;
            }
          }
        }
      }}
    >
      {facadeAccount.pasteZone}
    </div>
  );
}
