"use client";
import { requestPortalLiveResync } from "@/lib/portal/portal-live-resync";

import { useRef, useState, useTransition } from "react";
import {
  setProfileAvatarUrl,
  uploadProfileAvatar,
  useDiscordAvatar,
} from "@/app/profile-actions";
import { facadeAccount } from "@/content/facade";
import type { CompteAvatarSourceLabel } from "@/lib/portal/compte-avatar-source";

type Layout = "default" | "cefTablet";

export function ProfileAvatarEditor({
  displayName,
  previewUrl,
  compact = false,
  layout = compact ? "default" : "default",
  roleLabel,
  statusLabel,
  avatarSource,
}: {
  displayName: string;
  previewUrl: string | null;
  compact?: boolean;
  layout?: Layout;
  roleLabel?: string;
  statusLabel?: string;
  avatarSource?: CompteAvatarSourceLabel | null;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [url, setUrl] = useState("");
  const [avatarMsg, setAvatarMsg] = useState<string | null>(null);
  const preview = previewUrl;
  const initial = displayName.trim().charAt(0).toUpperCase() || "?";
  const tablet = layout === "cefTablet";

  function refresh() {
    startTransition(() => {
      requestPortalLiveResync();
    });
  }

  async function uploadFile(file: File) {
    setAvatarMsg(null);
    const fd = new FormData();
    fd.set("file", file);
    await uploadProfileAvatar(fd);
    setAvatarMsg("Portrait mis à jour.");
    refresh();
  }

  if (tablet) {
    return (
      <div className="portal-card portal-compte-portrait h-full p-4">
        <h2 className="font-display text-base text-white">{facadeAccount.portraitTitle}</h2>
        <div className="mt-3 flex gap-3">
          <div className="shrink-0">
            {preview ? (
              <span className="scorp-avatar-frame scorp-avatar-frame--lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="" className="scorp-avatar-frame__img" />
              </span>
            ) : (
              <span className="scorp-avatar-frame scorp-avatar-frame--lg scorp-team-avatar--fallback text-2xl">
                {initial}
              </span>
            )}
            {avatarSource ? (
              <span className="portal-compte-avatar-source mt-1 block text-center">{avatarSource}</span>
            ) : null}
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="truncate font-medium text-white">{displayName}</p>
            {roleLabel ? <p className="mt-0.5 text-xs text-[var(--scorp-muted)]">{roleLabel}</p> : null}
            {statusLabel ? (
              <p className="mt-1 text-xs text-[var(--scorp-gold)]">{statusLabel}</p>
            ) : null}
          </div>
        </div>

        <PasteZone
          tablet
          disabled={pending}
          label="Glisser-déposer ou coller une image"
          onFile={(file) => void uploadFile(file)}
        />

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
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pending}
            className="scorp-btn-ghost px-2 py-1 text-xs"
            onClick={() => fileRef.current?.click()}
          >
            {facadeAccount.pickFile}
          </button>
          <form
            action={async () => {
              setAvatarMsg(null);
              await useDiscordAvatar();
              setAvatarMsg("Avatar Discord appliqué.");
              refresh();
            }}
          >
            <button type="submit" disabled={pending} className="scorp-btn-ghost px-2 py-1 text-xs">
              {facadeAccount.useDiscord}
            </button>
          </form>
        </div>

        <form
          className="mt-2 flex flex-nowrap items-center gap-2"
          action={async (fd) => {
            setAvatarMsg(null);
            fd.set("avatarUrl", url);
            await setProfileAvatarUrl(fd);
            setAvatarMsg("URL enregistrée.");
            refresh();
          }}
        >
          <input
            type="url"
            name="avatarUrl"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://…"
            className="portal-compte-field min-w-0 flex-1 text-xs"
          />
          <button
            type="submit"
            disabled={pending || !url.startsWith("https://")}
            className="scorp-btn-primary shrink-0 px-3 py-1.5 text-xs disabled:opacity-50"
          >
            {facadeAccount.urlSave}
          </button>
        </form>
        {avatarMsg ? (
          <p className="portal-compte-inline-feedback portal-compte-inline-feedback--ok mt-2" role="status">
            {avatarMsg}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`portal-card h-full ${compact ? "p-4" : "p-6"}`}>
      <h2 className={`font-display text-white ${compact ? "text-lg" : "text-xl"}`}>{facadeAccount.portraitTitle}</h2>
      {!compact ? <p className="mt-2 text-sm text-[var(--scorp-muted)]">{facadeAccount.portraitHint}</p> : null}

      <div className={`flex flex-wrap items-start gap-4 ${compact ? "mt-3" : "mt-6"}`}>
        {preview ? (
          <span className="scorp-avatar-frame scorp-avatar-frame--lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="" className="scorp-avatar-frame__img" />
          </span>
        ) : (
          <span className="scorp-avatar-frame scorp-avatar-frame--lg scorp-team-avatar--fallback text-2xl">
            {initial}
          </span>
        )}

        <div className="min-w-[min(100%,280px)] flex-1 space-y-4">
          <PasteZone compact={compact} disabled={pending} onFile={(file) => void uploadFile(file)} />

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
  compact = false,
  tablet = false,
  label,
}: {
  disabled: boolean;
  onFile: (file: File) => void;
  compact?: boolean;
  tablet?: boolean;
  label?: string;
}) {
  const [active, setActive] = useState(false);
  const text = label ?? facadeAccount.pasteZone;

  return (
    <div
      role="textbox"
      tabIndex={0}
      aria-label={text}
      className={`rounded border border-dashed text-center text-sm transition-colors ${
        tablet ? "mt-3 min-h-[52px] max-h-16 px-3 py-2 text-xs leading-snug" : compact ? "px-4 py-2.5" : "px-4 py-6"
      } ${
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
      {text}
    </div>
  );
}